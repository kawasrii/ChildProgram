// block-editor.js — Drag & Drop block programming UI

/**
 * Block type definitions
 */
const BLOCK_TYPES = {
    // Robot stage blocks
    right: { icon: '→', label: 'みぎに', css: 'block-right', hasValue: true, defaultValue: 1, unit: 'すすむ' },
    left: { icon: '←', label: 'ひだりに', css: 'block-left', hasValue: true, defaultValue: 1, unit: 'すすむ' },
    up: { icon: '↑', label: 'うえに', css: 'block-up', hasValue: true, defaultValue: 1, unit: 'すすむ' },
    down: { icon: '↓', label: 'したに', css: 'block-down', hasValue: true, defaultValue: 1, unit: 'すすむ' },
    loop: { icon: '🔁', label: '', css: 'block-loop', hasValue: true, defaultValue: 2, unit: 'かい くりかえす' },
    color: { icon: '🖊', label: 'いろをかえる', css: 'block-color', hasValue: false },

    // Dice stage blocks
    throw: { icon: '🎲', label: 'なげる つよさ', css: 'block-throw', hasValue: true, defaultValue: 5, unit: '' },
    spin: { icon: '🌀', label: 'まわす ちから', css: 'block-spin', hasValue: true, defaultValue: 3, unit: '' },

    // Dice Isometric Puzzle commands
    dl: { icon: '↙', label: '左下に', css: 'block-blue', hasValue: false },
    dr: { icon: '↘', label: '右下に', css: 'block-red', hasValue: false },
    ul: { icon: '↖', label: '左上に', css: 'block-yellow', hasValue: false },
    ur: { icon: '↗', label: '右上に', css: 'block-green', hasValue: false },
};

/**
 * Create the block palette with available blocks
 */
export function createBlockPanel(container, blockTypes = ['right', 'left', 'up', 'down', 'loop', 'color']) {
    const panel = document.createElement('div');
    panel.className = 'block-panel';

    // Palette
    const palette = document.createElement('div');
    palette.className = 'block-palette';
    palette.id = 'block-palette';

    blockTypes.forEach(type => {
        const block = createPaletteBlock(type);
        palette.appendChild(block);
    });

    // Program area
    const program = document.createElement('div');
    program.className = 'block-program';
    program.id = 'block-program';
    program.innerHTML = '<div style="color: #ADB5BD; text-align: center; padding: 20px; font-size: 0.9rem; pointer-events: none;">ブロックをここにドラッグしてね</div>';

    // Drop zone events
    program.addEventListener('dragover', (e) => {
        e.preventDefault();
        program.classList.add('drag-over');
    });
    program.addEventListener('dragleave', () => {
        program.classList.remove('drag-over');
    });
    program.addEventListener('drop', (e) => {
        e.preventDefault();
        program.classList.remove('drag-over');
        const blockType = e.dataTransfer.getData('text/plain');
        if (blockType && BLOCK_TYPES[blockType]) {
            // Remove placeholder
            const placeholder = program.querySelector('[style*="pointer-events: none"]');
            if (placeholder) placeholder.remove();

            const programBlock = createProgramBlock(blockType, program);
            program.appendChild(programBlock);
        }
    });

    // Touch support for mobile
    setupTouchDragDrop(palette, program);

    panel.appendChild(palette);
    panel.appendChild(program);
    container.appendChild(panel);

    return panel;
}

/**
 * Create a block in the palette (draggable source)
 */
function createPaletteBlock(type) {
    const def = BLOCK_TYPES[type];
    const block = document.createElement('div');
    block.className = `block ${def.css}`;
    block.draggable = true;
    block.dataset.blockType = type;

    block.innerHTML = `
    <span class="block-icon">${def.icon}</span>
    <span>${def.label}</span>
    ${def.hasValue ? `<input type="number" value="${def.defaultValue}" min="1" max="10" onclick="event.stopPropagation()" readonly>` : ''}
    ${def.unit ? `<span>${def.unit}</span>` : ''}
  `;

    block.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', type);
        block.style.opacity = '0.5';
    });
    block.addEventListener('dragend', () => {
        block.style.opacity = '1';
    });

    return block;
}

/**
 * Create a block in the program area (removable)
 */
function createProgramBlock(type, programContainer) {
    const def = BLOCK_TYPES[type];
    const wrapper = document.createElement('div');
    wrapper.className = 'block-in-program';
    wrapper.dataset.blockType = type;

    const block = document.createElement('div');
    block.className = `block ${def.css}`;

    block.innerHTML = `
    <span class="block-icon">${def.icon}</span>
    <span>${def.label}</span>
    ${def.hasValue ? `<input type="number" value="${def.defaultValue}" min="1" max="10">` : ''}
    ${def.unit ? `<span>${def.unit}</span>` : ''}
  `;

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'block-delete';
    deleteBtn.textContent = '×';
    deleteBtn.addEventListener('click', () => {
        wrapper.remove();
        // Show placeholder if program is empty
        if (programContainer.children.length === 0) {
            programContainer.innerHTML = '<div style="color: #ADB5BD; text-align: center; padding: 20px; font-size: 0.9rem; pointer-events: none;">ブロックをここにドラッグしてね</div>';
        }
    });

    wrapper.appendChild(block);
    wrapper.appendChild(deleteBtn);

    // Entry animation
    wrapper.style.animation = 'none';
    wrapper.style.transform = 'scale(0.8)';
    wrapper.style.opacity = '0';
    requestAnimationFrame(() => {
        wrapper.style.transition = 'transform 300ms cubic-bezier(0.34, 1.56, 0.64, 1), opacity 200ms';
        wrapper.style.transform = 'scale(1)';
        wrapper.style.opacity = '1';
    });

    return wrapper;
}

/**
 * Read the current program as an array of instructions
 */
export function readProgram(container) {
    const programArea = container.querySelector('#block-program');
    if (!programArea) return [];

    const blocks = programArea.querySelectorAll('.block-in-program');
    const instructions = [];

    blocks.forEach(wrapper => {
        const type = wrapper.dataset.blockType;
        const input = wrapper.querySelector('input[type="number"]');
        const value = input ? parseInt(input.value) || 1 : 0;
        instructions.push({ type, value });
    });

    return instructions;
}

/**
 * Clear program area
 */
export function clearProgram(container) {
    const programArea = container.querySelector('#block-program');
    if (programArea) {
        programArea.innerHTML = '<div style="color: #ADB5BD; text-align: center; padding: 20px; font-size: 0.9rem; pointer-events: none;">ブロックをここにドラッグしてね</div>';
    }
}

/**
 * Touch-based drag and drop support for mobile
 */
function setupTouchDragDrop(palette, program) {
    let draggedType = null;
    let ghostEl = null;

    palette.addEventListener('touchstart', (e) => {
        const block = e.target.closest('.block');
        if (!block) return;
        draggedType = block.dataset.blockType;

        // Create ghost element
        ghostEl = block.cloneNode(true);
        ghostEl.style.position = 'fixed';
        ghostEl.style.zIndex = '9999';
        ghostEl.style.pointerEvents = 'none';
        ghostEl.style.opacity = '0.8';
        ghostEl.style.transform = 'scale(1.1)';
        document.body.appendChild(ghostEl);

        const touch = e.touches[0];
        ghostEl.style.left = (touch.clientX - 40) + 'px';
        ghostEl.style.top = (touch.clientY - 20) + 'px';
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
        if (!ghostEl) return;
        const touch = e.touches[0];
        ghostEl.style.left = (touch.clientX - 40) + 'px';
        ghostEl.style.top = (touch.clientY - 20) + 'px';

        // Highlight drop zone
        const rect = program.getBoundingClientRect();
        if (touch.clientX >= rect.left && touch.clientX <= rect.right &&
            touch.clientY >= rect.top && touch.clientY <= rect.bottom) {
            program.classList.add('drag-over');
        } else {
            program.classList.remove('drag-over');
        }
    }, { passive: true });

    document.addEventListener('touchend', (e) => {
        if (!ghostEl || !draggedType) {
            cleanup();
            return;
        }

        const touch = e.changedTouches[0];
        const rect = program.getBoundingClientRect();

        if (touch.clientX >= rect.left && touch.clientX <= rect.right &&
            touch.clientY >= rect.top && touch.clientY <= rect.bottom) {
            // Drop!
            const placeholder = program.querySelector('[style*="pointer-events: none"]');
            if (placeholder) placeholder.remove();

            if (BLOCK_TYPES[draggedType]) {
                const programBlock = createProgramBlock(draggedType, program);
                program.appendChild(programBlock);
            }
        }

        cleanup();
    });

    function cleanup() {
        if (ghostEl) {
            ghostEl.remove();
            ghostEl = null;
        }
        draggedType = null;
        program.classList.remove('drag-over');
    }
}
