# Pink Friday

Competitive shopping at the Liberation Sale. Grab stock, ram rivals so they spill theirs, and pay before the round ends. Only paid items count.

- Steer: arrows or WASD. Ram: Space. Throw your cheapest item: F or click. Answer Kyle: E. Mute: M. Street or overhead camera: C. On a phone: drag, and use the buttons.
- Four restocks per round: First, Second, Third and Fourth Wave. One golden item appears at the centre each time.
- A thrown item stuns a rival, knocks stock out of their trolley, and then lies on the floor for anyone to take.
- CPU shoppers: Easy, Normal or Hard. Every level has human limits: reaction time, sight range, hesitation, steering and aim errors. The numbers are in content.js (LEVELS).
- Co-op: in a crew, pick Co-op or Versus before the round. In co-op the crew is one team against the CPU shoppers: scores add up, teammates cannot hurt each other, and a throw to a teammate passes your best item.
- The Mega Discount appears three times. Keep it for 8 seconds, then pay, and the whole trolley counts double. A ram or a hit knocks it loose.
- Multiplayer is browser to browser (WebRTC through Trystero) for people who open the same invite link. CPU shoppers fill the empty places.

- Graphics button: Ultra, High or Low. The game lowers the level by itself when the frame rate drops, unless you picked one.
- Everything on screen is generated in code: no downloaded models or textures. people.js sculpts the shoppers, world.js builds the shop and street, gfx.js does light, reflections and film effects.

Plain scripts, no build step: serve this folder with any static server.
