// physics.js — Matter.js initialization & helpers
import Matter from 'matter-js';

const { Engine, Render, Runner, Bodies, Body, Composite, Events, Mouse, MouseConstraint, Vector } = Matter;

/**
 * Create a physics world with renderer attached to a canvas
 */
export function createPhysicsWorld(canvas, options = {}) {
    const width = options.width || 600;
    const height = options.height || 450;

    canvas.width = width;
    canvas.height = height;

    const engine = Engine.create({
        gravity: { x: 0, y: options.gravity ?? 1 }
    });

    const render = Render.create({
        canvas: canvas,
        engine: engine,
        options: {
            width,
            height,
            wireframes: false,
            background: options.background || '#1A1545',
            pixelRatio: window.devicePixelRatio || 1,
        }
    });

    const runner = Runner.create();

    return { engine, render, runner, width, height };
}

/**
 * Start physics simulation
 */
export function startWorld(world) {
    Render.run(world.render);
    Runner.run(world.runner, world.engine);
}

/**
 * Stop and clean up physics world
 */
export function destroyWorld(world) {
    if (!world) return;
    if (world.render) Render.stop(world.render);
    if (world.runner) Runner.stop(world.runner);
    if (world.engine) {
        Composite.clear(world.engine.world, false);
        Engine.clear(world.engine);
    }
}

/**
 * Create a static wall
 */
export function createWall(x, y, w, h, options = {}) {
    return Bodies.rectangle(x, y, w, h, {
        isStatic: true,
        render: {
            fillStyle: options.color || 'rgba(255,255,255,0.08)',
            strokeStyle: 'rgba(255,255,255,0.15)',
            lineWidth: 1,
        },
        ...options
    });
}

/**
 * Create floor + walls boundaries
 */
export function createBounds(width, height, thickness = 30) {
    return [
        createWall(width / 2, height + thickness / 2, width + thickness * 2, thickness, { color: 'rgba(255,255,255,0.06)' }),
        createWall(-thickness / 2, height / 2, thickness, height, { color: 'rgba(255,255,255,0.06)' }),
        createWall(width + thickness / 2, height / 2, thickness, height, { color: 'rgba(255,255,255,0.06)' }),
    ];
}

/**
 * Create a ball body
 */
export function createBall(x, y, radius, options = {}) {
    return Bodies.circle(x, y, radius, {
        restitution: options.restitution ?? 0.6,
        friction: options.friction ?? 0.3,
        density: options.density ?? 0.001,
        render: {
            fillStyle: options.color || '#FF6B8A',
            strokeStyle: options.strokeColor || '#E53935',
            lineWidth: 2,
        },
        ...options
    });
}

/**
 * Add mouse interaction to a world
 */
export function addMouseControl(world, canvas) {
    const mouse = Mouse.create(canvas);
    const mouseConstraint = MouseConstraint.create(world.engine, {
        mouse: mouse,
        constraint: {
            stiffness: 0.2,
            render: { visible: false }
        }
    });
    Composite.add(world.engine.world, mouseConstraint);
    world.render.mouse = mouse;
    return mouseConstraint;
}

export { Engine, Render, Runner, Bodies, Body, Composite, Events, Mouse, MouseConstraint, Vector };
