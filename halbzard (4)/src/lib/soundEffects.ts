/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class SoundManager {
  private ctx: AudioContext | null = null;
  private enabled: boolean = true;
  private volume: number = 0.3; // Default 30%
  private activeNodes: { osc: OscillatorNode[]; gain: GainNode[] }[] = [];

  constructor() {
    // Load preference
    if (typeof window !== 'undefined') {
      const savedEnabled = localStorage.getItem('halbzard_sound_enabled');
      this.enabled = savedEnabled !== 'false'; // Default to true

      const savedVol = localStorage.getItem('halbzard_sound_volume');
      if (savedVol) {
        this.volume = parseFloat(savedVol);
      }

      // Initialize on first user interaction to bypass browser auto-play restrictions
      const initAudio = () => {
        this.init();
        window.removeEventListener('click', initAudio, true);
        window.removeEventListener('touchstart', initAudio, true);
      };
      window.addEventListener('click', initAudio, true);
      window.addEventListener('touchstart', initAudio, true);
    }
  }

  private init() {
    if (!this.ctx && typeof window !== 'undefined') {
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        this.ctx = new AudioContextClass();
      } catch (e) {
        console.warn('Web Audio API not supported in this browser.', e);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public toggleSound(): boolean {
    this.enabled = !this.enabled;
    localStorage.setItem('halbzard_sound_enabled', String(this.enabled));
    return this.enabled;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    localStorage.setItem('halbzard_sound_volume', String(this.volume));
  }

  /**
   * Prevents overlapping by stopping and fading out all active synthesizer nodes.
   */
  private stopAllActive() {
    try {
      const now = this.ctx ? this.ctx.currentTime : 0;
      this.activeNodes.forEach(({ osc, gain }) => {
        gain.forEach((g) => {
          try {
            g.gain.cancelScheduledValues(now);
            g.gain.setValueAtTime(Math.max(0.0001, g.gain.value || 0.0001), now);
            g.gain.linearRampToValueAtTime(0, now + 0.05);
          } catch (e) {}
        });
        osc.forEach((o) => {
          try {
            o.stop(now + 0.05);
          } catch (e) {}
        });
      });
      this.activeNodes = [];
    } catch (e) {}
  }

  /**
   * Helper to create a tracked oscillator and gain node group.
   */
  private createSynth(type: OscillatorType = 'sine', filterType?: BiquadFilterType) {
    this.init();
    if (!this.ctx || !this.enabled) return null;

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    let lastNode: AudioNode = osc;

    osc.type = type;

    if (filterType) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType;
      lastNode.connect(filter);
      lastNode = filter;
    }

    lastNode.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    return { osc, gainNode, ctx: this.ctx };
  }

  private registerPlayback(osc: OscillatorNode | OscillatorNode[], gain: GainNode | GainNode[]) {
    const oscArray = Array.isArray(osc) ? osc : [osc];
    const gainArray = Array.isArray(gain) ? gain : [gain];
    this.activeNodes.push({ osc: oscArray, gain: gainArray });
  }

  // ==========================================
  // PREMIUM SOUND EFFECTS EVENTS
  // ==========================================

  // 1. Navigation (Very soft, short high-frequency click)
  public playClick() {
    this.stopAllActive();
    const synth = this.createSynth('sine');
    if (!synth) return;
    const { osc, gainNode, ctx } = synth;
    const now = ctx.currentTime;

    osc.frequency.setValueAtTime(1000, now);
    osc.frequency.exponentialRampToValueAtTime(400, now + 0.06);

    gainNode.gain.setValueAtTime(this.volume * 0.4, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.start(now);
    osc.stop(now + 0.07);
    this.registerPlayback(osc, gainNode);
  }

  // 2. Wishlist - Add (Favorite upward luxury double-tone)
  public playWishlistAdd() {
    try {
      this.stopAllActive();
      this.init();
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;

      const synth1 = this.createSynth('triangle');
      const synth2 = this.createSynth('triangle');
      if (!synth1 || !synth2) return;

      // First note: E5 (659.25Hz)
      synth1.osc.frequency.setValueAtTime(659.25, now);
      synth1.gainNode.gain.setValueAtTime(this.volume * 0.5, now);
      synth1.gainNode.gain.linearRampToValueAtTime(0.001, now + 0.15);
      synth1.osc.start(now);
      synth1.osc.stop(now + 0.16);

      // Second note: B5 (987.77Hz) after 75ms delay
      synth2.osc.frequency.setValueAtTime(987.77, now + 0.075);
      synth2.gainNode.gain.setValueAtTime(0, now);
      synth2.gainNode.gain.setValueAtTime(this.volume * 0.6, now + 0.075);
      synth2.gainNode.gain.linearRampToValueAtTime(0.001, now + 0.25);
      synth2.osc.start(now + 0.075);
      synth2.osc.stop(now + 0.26);

      this.registerPlayback([synth1.osc, synth2.osc], [synth1.gainNode, synth2.gainNode]);
    } catch (e) {
      console.warn('Audio playback error', e);
    }
  }

  // 3. Wishlist - Remove (Downward soft triangle release)
  public playWishlistRemove() {
    try {
      this.stopAllActive();
      this.init();
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;

      const synth1 = this.createSynth('triangle');
      const synth2 = this.createSynth('triangle');
      if (!synth1 || !synth2) return;

      // First note: B5 (987.77Hz)
      synth1.osc.frequency.setValueAtTime(987.77, now);
      synth1.gainNode.gain.setValueAtTime(this.volume * 0.45, now);
      synth1.gainNode.gain.linearRampToValueAtTime(0.001, now + 0.1);
      synth1.osc.start(now);
      synth1.osc.stop(now + 0.11);

      // Second note: E5 (659.25Hz) after 50ms
      synth2.osc.frequency.setValueAtTime(659.25, now + 0.05);
      synth2.gainNode.gain.setValueAtTime(0, now);
      synth2.gainNode.gain.setValueAtTime(this.volume * 0.45, now + 0.05);
      synth2.gainNode.gain.linearRampToValueAtTime(0.001, now + 0.2);
      synth2.osc.start(now + 0.05);
      synth2.osc.stop(now + 0.21);

      this.registerPlayback([synth1.osc, synth2.osc], [synth1.gainNode, synth2.gainNode]);
    } catch (e) {
      console.warn('Audio playback error', e);
    }
  }

  // 4. Shopping Cart - Add (Metallic clasp/ring high-pass double tap)
  public playCartAdd() {
    this.stopAllActive();
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    const synth1 = this.createSynth('sine', 'highpass');
    const synth2 = this.createSynth('triangle', 'highpass');
    if (!synth1 || !synth2) return;

    // Primary ring
    synth1.osc.frequency.setValueAtTime(1400, now);
    synth1.osc.frequency.exponentialRampToValueAtTime(2000, now + 0.12);
    synth1.gainNode.gain.setValueAtTime(this.volume * 0.5, now);
    synth1.gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    synth1.osc.start(now);
    synth1.osc.stop(now + 0.17);

    // Staggered higher clasp resonance
    synth2.osc.frequency.setValueAtTime(1800, now + 0.025);
    synth2.osc.frequency.exponentialRampToValueAtTime(2400, now + 0.15);
    synth2.gainNode.gain.setValueAtTime(0, now);
    synth2.gainNode.gain.setValueAtTime(this.volume * 0.4, now + 0.025);
    synth2.gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    synth2.osc.start(now + 0.025);
    synth2.osc.stop(now + 0.21);

    this.registerPlayback([synth1.osc, synth2.osc], [synth1.gainNode, synth2.gainNode]);
  }

  // 5. Shopping Cart - Remove (Soft quick downward sweep)
  public playCartRemove() {
    this.stopAllActive();
    const synth = this.createSynth('sine');
    if (!synth) return;
    const { osc, gainNode, ctx } = synth;
    const now = ctx.currentTime;

    osc.frequency.setValueAtTime(800, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.12);

    gainNode.gain.setValueAtTime(this.volume * 0.45, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.start(now);
    osc.stop(now + 0.13);
    this.registerPlayback(osc, gainNode);
  }

  // 6. Quantity Change (Tiny bandpass woody click)
  public playQuantityChange() {
    this.stopAllActive();
    const synth = this.createSynth('sine', 'bandpass');
    if (!synth) return;
    const { osc, gainNode, ctx } = synth;
    const now = ctx.currentTime;

    osc.frequency.setValueAtTime(1500, now);
    gainNode.gain.setValueAtTime(this.volume * 0.35, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    osc.start(now);
    osc.stop(now + 0.04);
    this.registerPlayback(osc, gainNode);
  }

  // 7. Orders - Success (Satisfying warm major chord chime)
  public playOrderSuccess() {
    this.stopAllActive();
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    // Beautiful major 7th chord (C5, E5, G5, B5)
    const notes = [523.25, 659.25, 783.99, 987.77];
    const oscs: OscillatorNode[] = [];
    const gains: GainNode[] = [];

    notes.forEach((freq, idx) => {
      const delay = idx * 0.055;
      const synth = this.createSynth('sine');
      if (synth) {
        synth.osc.frequency.setValueAtTime(freq, now + delay);
        synth.gainNode.gain.setValueAtTime(0, now);
        synth.gainNode.gain.setValueAtTime(this.volume * 0.35, now + delay);
        synth.gainNode.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.4);
        synth.osc.start(now + delay);
        synth.osc.stop(now + delay + 0.45);
        oscs.push(synth.osc);
        gains.push(synth.gainNode);
      }
    });

    this.registerPlayback(oscs, gains);
  }

  // 8. Orders - Failed / Generic Error (Gentle warm warning downward)
  public playOrderFailed() {
    this.stopAllActive();
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    const synth1 = this.createSynth('triangle');
    const synth2 = this.createSynth('triangle');
    if (!synth1 || !synth2) return;

    synth1.osc.frequency.setValueAtTime(210, now);
    synth1.osc.frequency.linearRampToValueAtTime(170, now + 0.25);
    synth1.gainNode.gain.setValueAtTime(this.volume * 0.6, now);
    synth1.gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    synth1.osc.start(now);
    synth1.osc.stop(now + 0.26);

    synth2.osc.frequency.setValueAtTime(215, now);
    synth2.osc.frequency.linearRampToValueAtTime(175, now + 0.25);
    synth2.gainNode.gain.setValueAtTime(this.volume * 0.4, now);
    synth2.gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    synth2.osc.start(now);
    synth2.osc.stop(now + 0.26);

    this.registerPlayback([synth1.osc, synth2.osc], [synth1.gainNode, synth2.gainNode]);
  }

  // 8b. Orders - Customer Cancellation (Subtle releases and downwards chime)
  public playCancelOrder() {
    this.stopAllActive();
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    const synth1 = this.createSynth('triangle');
    const synth2 = this.createSynth('triangle');
    if (!synth1 || !synth2) return;

    synth1.osc.frequency.setValueAtTime(320, now);
    synth1.osc.frequency.linearRampToValueAtTime(240, now + 0.3);
    synth1.gainNode.gain.setValueAtTime(this.volume * 0.5, now);
    synth1.gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    synth1.osc.start(now);
    synth1.osc.stop(now + 0.31);

    synth2.osc.frequency.setValueAtTime(160, now + 0.05);
    synth2.osc.frequency.linearRampToValueAtTime(120, now + 0.35);
    synth2.gainNode.gain.setValueAtTime(0, now);
    synth2.gainNode.gain.setValueAtTime(this.volume * 0.4, now + 0.05);
    synth2.gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    synth2.osc.start(now + 0.05);
    synth2.osc.stop(now + 0.36);

    this.registerPlayback([synth1.osc, synth2.osc], [synth1.gainNode, synth2.gainNode]);
  }

  // 9. Auth - Login Success (Beautiful upward sweep)
  public playAuthSuccess() {
    this.stopAllActive();
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    const synth1 = this.createSynth('sine');
    const synth2 = this.createSynth('sine');
    if (!synth1 || !synth2) return;

    synth1.osc.frequency.setValueAtTime(523.25, now); // C5
    synth1.gainNode.gain.setValueAtTime(this.volume * 0.45, now);
    synth1.gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    synth1.osc.start(now);
    synth1.osc.stop(now + 0.19);

    synth2.osc.frequency.setValueAtTime(783.99, now + 0.08); // G5
    synth2.gainNode.gain.setValueAtTime(0, now);
    synth2.gainNode.gain.setValueAtTime(this.volume * 0.5, now + 0.08);
    synth2.gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    synth2.osc.start(now + 0.08);
    synth2.osc.stop(now + 0.27);

    this.registerPlayback([synth1.osc, synth2.osc], [synth1.gainNode, synth2.gainNode]);
  }

  // 10. Auth - Register Success (Celebration sparkle)
  public playRegisterSuccess() {
    this.stopAllActive();
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    const oscs: OscillatorNode[] = [];
    const gains: GainNode[] = [];

    notes.forEach((freq, idx) => {
      const delay = idx * 0.045;
      const synth = this.createSynth('sine');
      if (synth) {
        synth.osc.frequency.setValueAtTime(freq, now + delay);
        synth.gainNode.gain.setValueAtTime(0, now);
        synth.gainNode.gain.setValueAtTime(this.volume * 0.35, now + delay);
        synth.gainNode.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.3);
        synth.osc.start(now + delay);
        synth.osc.stop(now + delay + 0.35);
        oscs.push(synth.osc);
        gains.push(synth.gainNode);
      }
    });

    this.registerPlayback(oscs, gains);
  }

  // 11. Auth - Logout (Small pleasant exit downward)
  public playLogout() {
    this.stopAllActive();
    const synth = this.createSynth('sine');
    if (!synth) return;
    const { osc, gainNode, ctx } = synth;
    const now = ctx.currentTime;

    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.14);

    gainNode.gain.setValueAtTime(this.volume * 0.45, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.start(now);
    osc.stop(now + 0.15);
    this.registerPlayback(osc, gainNode);
  }

  // 12. Auth - Wrong Password / Warning (Soft warning chime)
  public playWarning() {
    this.stopAllActive();
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    const synth1 = this.createSynth('triangle');
    if (!synth1) return;

    synth1.osc.frequency.setValueAtTime(293.66, now); // D4
    synth1.osc.frequency.setValueAtTime(220.0, now + 0.09); // A3
    synth1.gainNode.gain.setValueAtTime(this.volume * 0.55, now);
    synth1.gainNode.gain.setValueAtTime(this.volume * 0.55, now + 0.09);
    synth1.gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    synth1.osc.start(now);
    synth1.osc.stop(now + 0.25);
    this.registerPlayback(synth1.osc, synth1.gainNode);
  }

  // 13. Admin Dashboard - Product / Coupon Created (Upward chime success)
  public playProductCreated() {
    this.stopAllActive();
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    const synth1 = this.createSynth('sine');
    const synth2 = this.createSynth('sine');
    if (!synth1 || !synth2) return;

    synth1.osc.frequency.setValueAtTime(587.33, now); // D5
    synth1.gainNode.gain.setValueAtTime(this.volume * 0.35, now);
    synth1.gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    synth1.osc.start(now);
    synth1.osc.stop(now + 0.15);

    synth2.osc.frequency.setValueAtTime(880.0, now + 0.045); // A5
    synth2.gainNode.gain.setValueAtTime(0, now);
    synth2.gainNode.gain.setValueAtTime(this.volume * 0.45, now + 0.045);
    synth2.gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    synth2.osc.start(now + 0.045);
    synth2.osc.stop(now + 0.22);

    this.registerPlayback([synth1.osc, synth2.osc], [synth1.gainNode, synth2.gainNode]);
  }

  // 14. Admin Dashboard - Product Updated / Status Changed (Crisp double confirmation)
  public playProductUpdated() {
    this.stopAllActive();
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    const synth1 = this.createSynth('sine');
    const synth2 = this.createSynth('sine');
    if (!synth1 || !synth2) return;

    synth1.osc.frequency.setValueAtTime(659.25, now); // E5
    synth1.gainNode.gain.setValueAtTime(this.volume * 0.35, now);
    synth1.gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    synth1.osc.start(now);
    synth1.osc.stop(now + 0.09);

    synth2.osc.frequency.setValueAtTime(783.99, now + 0.04); // G5
    synth2.gainNode.gain.setValueAtTime(0, now);
    synth2.gainNode.gain.setValueAtTime(this.volume * 0.45, now + 0.04);
    synth2.gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    synth2.osc.start(now + 0.04);
    synth2.osc.stop(now + 0.17);

    this.registerPlayback([synth1.osc, synth2.osc], [synth1.gainNode, synth2.gainNode]);
  }

  // 15. Admin Dashboard - Product Deleted (Soft triangle swept down)
  public playProductDeleted() {
    this.stopAllActive();
    const synth = this.createSynth('triangle');
    if (!synth) return;
    const { osc, gainNode, ctx } = synth;
    const now = ctx.currentTime;

    osc.frequency.setValueAtTime(330, now);
    osc.frequency.linearRampToValueAtTime(140, now + 0.18);

    gainNode.gain.setValueAtTime(this.volume * 0.55, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.start(now);
    osc.stop(now + 0.19);
    this.registerPlayback(osc, gainNode);
  }

  // 16. Buttons - Hover (Extremely feather-light high frequency tap - does not stop other sounds)
  public playHover() {
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    const synth = this.createSynth('sine', 'highpass');
    if (!synth) return;

    synth.osc.frequency.setValueAtTime(2400, now);
    synth.gainNode.gain.setValueAtTime(this.volume * 0.06, now); // Quiet 6% volume
    synth.gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.012);

    synth.osc.start(now);
    synth.osc.stop(now + 0.015);
  }

  // 17. Buttons - Click (Minimal, elegant)
  public playButtonClick() {
    this.stopAllActive();
    const synth = this.createSynth('sine');
    if (!synth) return;
    const { osc, gainNode, ctx } = synth;
    const now = ctx.currentTime;

    osc.frequency.setValueAtTime(840, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.05);

    gainNode.gain.setValueAtTime(this.volume * 0.35, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.start(now);
    osc.stop(now + 0.06);
    this.registerPlayback(osc, gainNode);
  }

  // 18. Notifications - Success
  public playNotificationSuccess() {
    this.playAuthSuccess();
  }

  // 19. Notifications - Warning
  public playNotificationWarning() {
    this.playWarning();
  }

  // 20. Notifications - Error
  public playNotificationError() {
    this.playOrderFailed();
  }

  public playError() {
    this.playOrderFailed();
  }

  // 21. Notifications - Info (Soft digital droplet chime)
  public playNotificationInfo() {
    this.stopAllActive();
    const synth = this.createSynth('sine');
    if (!synth) return;
    const { osc, gainNode, ctx } = synth;
    const now = ctx.currentTime;

    osc.frequency.setValueAtTime(1250, now);
    osc.frequency.exponentialRampToValueAtTime(1550, now + 0.08);

    gainNode.gain.setValueAtTime(this.volume * 0.35, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.start(now);
    osc.stop(now + 0.09);
    this.registerPlayback(osc, gainNode);
  }

  // 22. Search - Results Appear (Subtle bell shimmer)
  public playSearchAppear() {
    this.stopAllActive();
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    const synth1 = this.createSynth('sine', 'highpass');
    const synth2 = this.createSynth('sine', 'highpass');
    if (!synth1 || !synth2) return;

    synth1.osc.frequency.setValueAtTime(1150, now);
    synth1.gainNode.gain.setValueAtTime(this.volume * 0.32, now);
    synth1.gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    synth1.osc.start(now);
    synth1.osc.stop(now + 0.13);

    synth2.osc.frequency.setValueAtTime(1750, now + 0.025);
    synth2.gainNode.gain.setValueAtTime(0, now);
    synth2.gainNode.gain.setValueAtTime(this.volume * 0.42, now + 0.025);
    synth2.gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    synth2.osc.start(now + 0.025);
    synth2.osc.stop(now + 0.18);

    this.registerPlayback([synth1.osc, synth2.osc], [synth1.gainNode, synth2.gainNode]);
  }

  // 23. Filters - Selection click
  public playFilterSelect() {
    this.stopAllActive();
    const synth = this.createSynth('sine');
    if (!synth) return;
    const { osc, gainNode, ctx } = synth;
    const now = ctx.currentTime;

    osc.frequency.setValueAtTime(1050, now);
    osc.frequency.exponentialRampToValueAtTime(650, now + 0.04);

    gainNode.gain.setValueAtTime(this.volume * 0.32, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.start(now);
    osc.stop(now + 0.05);
    this.registerPlayback(osc, gainNode);
  }

  // 24. Modal Windows - Open (Soft popup)
  public playModalOpen() {
    this.stopAllActive();
    const synth = this.createSynth('sine');
    if (!synth) return;
    const { osc, gainNode, ctx } = synth;
    const now = ctx.currentTime;

    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.1);

    gainNode.gain.setValueAtTime(this.volume * 0.45, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.start(now);
    osc.stop(now + 0.11);
    this.registerPlayback(osc, gainNode);
  }

  // 25. Modal Windows - Close (Downward sweep)
  public playModalClose() {
    this.stopAllActive();
    const synth = this.createSynth('sine');
    if (!synth) return;
    const { osc, gainNode, ctx } = synth;
    const now = ctx.currentTime;

    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.08);

    gainNode.gain.setValueAtTime(this.volume * 0.35, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.start(now);
    osc.stop(now + 0.09);
    this.registerPlayback(osc, gainNode);
  }

  // 26. Settings - Save / General Success
  public playSettingsSave() {
    this.playProductCreated(); // Upward double-chime
  }

  // 27. Settings - Warning before reset (Urgent soft alert notes)
  public playSettingsResetWarning() {
    this.stopAllActive();
    this.init();
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    const synth1 = this.createSynth('triangle');
    if (!synth1) return;

    synth1.osc.frequency.setValueAtTime(320, now); // E4
    synth1.osc.frequency.setValueAtTime(320, now + 0.14);
    synth1.gainNode.gain.setValueAtTime(this.volume * 0.55, now);
    synth1.gainNode.gain.setValueAtTime(this.volume * 0.55, now + 0.14);
    synth1.gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    synth1.osc.start(now);
    synth1.osc.stop(now + 0.33);
    this.registerPlayback(synth1.osc, synth1.gainNode);
  }
}

export const sounds = new SoundManager();
