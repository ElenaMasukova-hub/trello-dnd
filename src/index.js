import './styles.css';
const STORAGE_KEY = 'trello-dnd-state';

// Состояние: массив из 3 колонок, каждая колонка — массив карточек (строк)
let state = loadState();

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try { return JSON.parse(raw); } catch (e) {}
  }
  return [[], [], []];
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function render() {
  document.querySelectorAll('.column').forEach((col, colIndex) => {
    const container = col.querySelector('.cards');
    container.innerHTML = '';
    state[colIndex].forEach((text, cardIndex) => {
      const card = document.createElement('div');
      card.className = 'card';
      card.draggable = true;
      card.dataset.col = colIndex;
      card.dataset.idx = cardIndex;
      card.textContent = text;

      const del = document.createElement('span');
      del.className = 'delete-btn';
      del.textContent = '✕';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        state[colIndex].splice(cardIndex, 1);
        saveState();
        render();
      });
      card.appendChild(del);

      card.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', JSON.stringify({ col: colIndex, idx: cardIndex }));
        card.classList.add('dragging');
      });

      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        document.querySelectorAll('.placeholder').forEach(p => p.remove());
      });

      container.appendChild(card);
    });
  });
}

// Добавление карточки
document.querySelectorAll('.add-card').forEach((btn, colIndex) => {
  btn.addEventListener('click', () => {
    const text = prompt('Введите текст карточки:');
    if (text && text.trim()) {
      state[colIndex].push(text.trim());
      saveState();
      render();
    }
  });
});

// Drag-and-drop: обработка колонок
document.querySelectorAll('.column').forEach((col) => {
  const container = col.querySelector('.cards');

  container.addEventListener('dragover', (e) => {
    e.preventDefault();
    const dragging = document.querySelector('.dragging');
    if (!dragging) return;

    // Удаляем старый placeholder
    document.querySelectorAll('.placeholder').forEach(p => p.remove());

    const placeholder = document.createElement('div');
    placeholder.className = 'placeholder';

    const afterElement = getDragAfterElement(container, e.clientY);
    if (afterElement) {
      container.insertBefore(placeholder, afterElement);
    } else {
      container.appendChild(placeholder);
    }
  });

  container.addEventListener('drop', (e) => {
    e.preventDefault();
    const data = JSON.parse(e.dataTransfer.getData('text/plain'));
    const dragging = document.querySelector('.dragging');
    if (!dragging) return;

    const targetCol = Number(col.dataset.column);
    const placeholder = container.querySelector('.placeholder');

    // Определяем индекс вставки
    let insertIdx = state[targetCol].length;
    if (placeholder) {
      const children = Array.from(container.children).filter(el => el.classList.contains('card') || el.classList.contains('placeholder'));
      const placeholderIdx = children.indexOf(placeholder);
      insertIdx = children.slice(0, placeholderIdx).filter(el => el.classList.contains('card')).length;
    }

    // Удаляем из исходной позиции
    const { col: srcCol, idx: srcIdx } = data;
    const [moved] = state[srcCol].splice(srcIdx, 1);

    // Корректируем индекс, если вставка в ту же колонку и после удаления
    if (srcCol === targetCol && srcIdx < insertIdx) {
      insertIdx--;
    }

    state[targetCol].splice(insertIdx, 0, moved);
    saveState();
    render();
  });
});

function getDragAfterElement(container, y) {
  const draggableElements = [...container.querySelectorAll('.card:not(.dragging)')];
  return draggableElements.reduce((closest, child) => {
    const box = child.getBoundingClientRect();
    const offset = y - box.top - box.height / 2;
    if (offset < 0 && offset > closest.offset) {
      return { offset, element: child };
    }
    return closest;
  }, { offset: Number.NEGATIVE_INFINITY }).element;
}

// Инициализация
render();