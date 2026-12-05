// Gestor de áudio em Web Audio API (sem ficheiros externos)
// Garante silêncio absoluto (zero osciladores ativos) quando o drone está parado/aterrado ou quando o som está desligado.

class GestorAudio {
  private ctx: AudioContext | null = null;
  public somAtivo = true;
  private oscPrincipal: OscillatorNode | null = null;
  private oscHarmonico: OscillatorNode | null = null;
  private ganhoHelices: GainNode | null = null;
  private filtroHelices: BiquadFilterNode | null = null;
  private nosSirene: Array<{ osc: OscillatorNode; ganho: GainNode }> = [];
  private timerSirene: number | null = null;
  public emVoo = false;

  private _garantirContexto(): AudioContext | null {
    if (!this.somAtivo) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private _garantirNosHelices(): boolean {
    const ctx = this._garantirContexto();
    if (!ctx) return false;
    if (this.oscPrincipal && this.oscHarmonico && this.ganhoHelices) return true;

    this.ganhoHelices = ctx.createGain();
    this.ganhoHelices.gain.setValueAtTime(0.0001, ctx.currentTime);

    // Filtro passa-baixo para simular o zumbido suave das hélices do Mini 5 Pro
    this.filtroHelices = ctx.createBiquadFilter();
    this.filtroHelices.type = 'lowpass';
    this.filtroHelices.frequency.value = 460;

    this.oscPrincipal = ctx.createOscillator();
    this.oscPrincipal.type = 'sawtooth';
    this.oscPrincipal.frequency.value = 115;

    this.oscHarmonico = ctx.createOscillator();
    this.oscHarmonico.type = 'triangle';
    this.oscHarmonico.frequency.value = 230;

    this.oscPrincipal.connect(this.filtroHelices);
    this.oscHarmonico.connect(this.filtroHelices);
    this.filtroHelices.connect(this.ganhoHelices);
    this.ganhoHelices.connect(ctx.destination);

    this.oscPrincipal.start();
    this.oscHarmonico.start();
    return true;
  }

  public definirSomAtivo(ativo: boolean): void {
    this.somAtivo = Boolean(ativo);
    if (!this.somAtivo) {
      this.silenciarHelices();
      this.pararSirene();
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public atualizarHelices(velocidadeMs: number, emVoo: boolean): void {
    this.emVoo = emVoo;
    const parado = !Number.isFinite(velocidadeMs) || velocidadeMs <= 0.02;

    // Silêncio absoluto quando o som está desligado, o drone está aterrado ou completamente parado
    if (!this.somAtivo || !emVoo || parado) {
      this.silenciarHelices();
      return;
    }

    if (
      !this._garantirNosHelices() ||
      !this.ctx ||
      !this.oscPrincipal ||
      !this.oscHarmonico ||
      !this.ganhoHelices
    ) {
      return;
    }

    const agora = this.ctx.currentTime;
    const fator = Math.min(1, Math.max(0, velocidadeMs / 12));
    const freqBase = 115 + fator * 135;
    const volume = 0.024 + fator * 0.052;

    this.oscPrincipal.frequency.setTargetAtTime(freqBase, agora, 0.06);
    this.oscHarmonico.frequency.setTargetAtTime(freqBase * 2.02, agora, 0.06);
    this.ganhoHelices.gain.setTargetAtTime(volume, agora, 0.06);
  }

  public silenciarHelices(): void {
    if (this.ganhoHelices && this.ctx) {
      const agora = this.ctx.currentTime;
      try {
        this.ganhoHelices.gain.cancelScheduledValues(agora);
        this.ganhoHelices.gain.setValueAtTime(0, agora);
        this.ganhoHelices.disconnect();
      } catch {
        // Ignora caso já desligado
      }
    }

    [this.oscPrincipal, this.oscHarmonico].forEach((osc) => {
      if (!osc) return;
      try {
        osc.stop();
      } catch {
        // Ignora caso já parado
      }
      try {
        osc.disconnect();
      } catch {
        // Ignora
      }
    });

    try {
      this.filtroHelices?.disconnect();
    } catch {
      // Ignora
    }

    this.oscPrincipal = null;
    this.oscHarmonico = null;
    this.ganhoHelices = null;
    this.filtroHelices = null;
  }

  public pararSirene(): void {
    if (this.timerSirene !== null) {
      window.clearTimeout(this.timerSirene);
      this.timerSirene = null;
    }
    this.nosSirene.forEach(({ osc, ganho }) => {
      try {
        osc.stop();
      } catch {
        // Ignora
      }
      try {
        osc.disconnect();
        ganho.disconnect();
      } catch {
        // Ignora
      }
    });
    this.nosSirene = [];
  }

  public tocarSireneAlerta(falsoAlarme = false): void {
    this.pararSirene();
    const ctx = this._garantirContexto();
    if (!ctx || !this.somAtivo) return;

    const agora = ctx.currentTime;

    if (falsoAlarme) {
      // Aviso grave e distinto para falsos alarmes (3 pulsos graves)
      const osc = ctx.createOscillator();
      const ganho = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(210, agora);
      osc.frequency.setValueAtTime(155, agora + 0.28);
      osc.frequency.setValueAtTime(210, agora + 0.56);
      osc.frequency.setValueAtTime(140, agora + 0.84);

      ganho.gain.setValueAtTime(0.0001, agora);
      ganho.gain.exponentialRampToValueAtTime(0.14, agora + 0.04);
      ganho.gain.setValueAtTime(0.14, agora + 1.05);
      ganho.gain.exponentialRampToValueAtTime(0.0001, agora + 1.25);

      osc.connect(ganho);
      ganho.connect(ctx.destination);
      osc.start(agora);
      osc.stop(agora + 1.28);
      this.nosSirene.push({ osc, ganho });
      this.timerSirene = window.setTimeout(() => this.pararSirene(), 1350);
      return;
    }

    // Sirene de emergência (variação aguda de dois tons)
    const osc = ctx.createOscillator();
    const ganho = ctx.createGain();
    osc.type = 'triangle';

    for (let i = 0; i < 4; i++) {
      const t0 = agora + i * 0.36;
      osc.frequency.setValueAtTime(680, t0);
      osc.frequency.linearRampToValueAtTime(980, t0 + 0.18);
      osc.frequency.linearRampToValueAtTime(680, t0 + 0.35);
    }

    ganho.gain.setValueAtTime(0.0001, agora);
    ganho.gain.exponentialRampToValueAtTime(0.15, agora + 0.03);
    ganho.gain.setValueAtTime(0.15, agora + 1.32);
    ganho.gain.exponentialRampToValueAtTime(0.0001, agora + 1.48);

    osc.connect(ganho);
    ganho.connect(ctx.destination);
    osc.start(agora);
    osc.stop(agora + 1.5);
    this.nosSirene.push({ osc, ganho });
    this.timerSirene = window.setTimeout(() => this.pararSirene(), 1550);
  }

  private _tocarTom(
    frequencia: number,
    duracao: number,
    tipo: OscillatorType = 'sine',
    volume = 0.12,
    atraso = 0
  ): void {
    const ctx = this._garantirContexto();
    if (!ctx || !this.somAtivo) return;

    const inicio = ctx.currentTime + atraso;
    const osc = ctx.createOscillator();
    const ganho = ctx.createGain();

    osc.type = tipo;
    osc.frequency.setValueAtTime(frequencia, inicio);

    ganho.gain.setValueAtTime(0.0001, inicio);
    ganho.gain.exponentialRampToValueAtTime(volume, inicio + 0.015);
    ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao);

    osc.connect(ganho);
    ganho.connect(ctx.destination);

    osc.start(inicio);
    osc.stop(inicio + duracao + 0.02);
  }

  public tocarEstrela(): void {
    this._tocarTom(659.25, 0.12, 'triangle', 0.14, 0);
    this._tocarTom(987.77, 0.22, 'triangle', 0.14, 0.09);
  }

  public tocarTarefa(): void {
    this._tocarTom(523.25, 0.12, 'sine', 0.12, 0);
    this._tocarTom(659.25, 0.12, 'sine', 0.12, 0.11);
    this._tocarTom(783.99, 0.28, 'sine', 0.15, 0.22);
  }

  public tocarColisao(): void {
    this._tocarTom(130, 0.18, 'sawtooth', 0.16, 0);
    this._tocarTom(90, 0.22, 'sawtooth', 0.12, 0.07);
  }
}

export const gestorAudio = new GestorAudio();
