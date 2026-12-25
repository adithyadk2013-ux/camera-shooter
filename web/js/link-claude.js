/* Camera Shooter - friends on the Claude page: everyone who has this page open right now. */
(function () {
  const CS = window.CS;
  CS.claudeLink = async function () {
    const room = await CS.device.use('room');
    if (!room) return null;
    let me = null;
    return {
      kind: 'claude',
      codes: false,
      get ready() { return Boolean(this.id); },
      get id() { if (!me) { const p = room.peers().find((q) => q.sameTab); me = p ? p.peer : null; } return me; },
      send(state) { Promise.resolve(room.presence({ cs2: state })).catch(() => { /* a short break in the line: the next one follows at once */ }); },
      peers() {
        const now = room.peers(), mine = now.find((q) => q.sameTab);
        if (mine) me = mine.peer;
        return now.filter((q) => q.kind === 'viewer' && q.presence).map((q) => ({ id: q.peer, state: q.presence.cs2 }));
      },
    };
  };
})();
