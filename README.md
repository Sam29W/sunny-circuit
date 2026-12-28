# Sunny Circuit 🏁

A 3D racing game built with **TypeScript, Three.js, and Vite**. Race against AI opponents on a classic oval track with realistic physics, dynamic camera, and immersive visuals.

[Play Live](https://sam29w.github.io/sunny-circuit/) *(if deployed)*

## 🎮 Features

### 🏎️ Core Racing
- **4 cars**: Player + 3 AI opponents with different skill levels
- **Arcade car physics**: Acceleration, braking, reverse, speed-sensitive steering, grip, and drifting
- **3 laps** around a closed oval track with checkpoints
- **Position tracking**: See your rank against AI opponents
- **Lap timer**: Track your best lap times

### 🏁 Track Features
- **Closed oval track** with two long straights and two curves
- **Kerbs**, **barriers**, **grass**, and **trees** for visual variety
- **Grandstands** for atmosphere
- **Dynamic camera** that follows your car smoothly
- **Mini-map** showing all car positions

### 🌤️ Visuals & Audio
- **Skybox** with gradient sky and sun glow
- **Fast-approaching fog** for depth
- **Particle effects** for tire smoke and dust
- **Engine sound** that changes pitch and volume with speed
- **60 FPS target** performance

### 🎮 Controls

| Key | Action |
|-----|--------|
| **W / ↑** | Accelerate |
| **S / ↓** | Brake / Reverse |
| **A / ←** | Steer Left |
| **D / →** | Steer Right |
| **Space** | Handbrake / Drift |
| **Esc** | Pause / Resume |

## 🚀 Getting Started

### Prerequisites
- Node.js 16+
- npm or yarn

### Installation

```bash
# Clone the repo
git clone https://github.com/Sam29W/sunny-circuit.git
cd sunny-circuit

# Install dependencies
npm install

# Start development server
npm run dev

# Open http://localhost:5173 in your browser
```

### Build for Production

```bash
npm run build
# Output goes to dist/
```

### Run Tests

```bash
npm test
```

## 📁 Project Structure

```
sunny-circuit/
├── src/
│   ├── main.js              # Entry point & game loop
│   ├── game.js              # Main game class & state
│   ├── car.js               & Car physics class
│   ├── aiCar.js             & AI opponent logic
│   ├── track.js             & Track generation
│   ├── collision.js         & Collision detection
│   ├── laps.js              & Lap timing system
│   ├── skybox.js            & Sky rendering
│   ├── particles.js         & Particle effects
│   ├── scene.js             & Three.js scene setup
│   ├── input.js             & Keyboard input handling
│   ├── config.js            & Game configuration
│   └── __tests__/           & Unit tests (vitest)
├── index.html               # HTML with UI overlay
├── vite.config.js           # Vite configuration
├── vitest.config.js         # Vitest configuration
├── package.json
└── README.md
```

## 🎯 Game Mechanics

### Physics
- **Acceleration**: Gradual speed increase when accelerating
- **Braking**: Faster deceleration when braking or reversing
- **Steering**: Speed-sensitive steering (less effective at high speeds)
- **Drifting**: Reduced grip when turning at high speed
- **Surface grip**: Reduced traction on grass vs. track
- **Barrier collisions**: Bounce off walls with speed penalty

### AI Opponents
- **3 AI opponents** with varying skill levels (0.4 to 0.9)
- **Track following**: AI navigates the track using waypoints
- **Speed variation**: Higher skill = higher max speed

## 🧪 Testing

The project includes **24 unit tests** covering:
- Car physics (acceleration, braking, steering, speed limits)
- Collision detection (track boundaries, barrier hits)
- Configuration values

Run tests anytime:

```bash
npm test
```

## 🎨 Visual Features

| Feature | Description |
|---------|-------------|
| Skybox | Gradient sky dome with sun glow |
| Lighting | Directional sunlight with shadows |
| Particles | Dust/smoke effects from tires |
| Minimap | Top-down view of all cars |
| Fog | Distance fog for depth |
| Materials | PBR materials with shadows |

## 📜 License

MIT License - feel free to use and modify!

---

Built with ❤️ using Three.js and Vite
