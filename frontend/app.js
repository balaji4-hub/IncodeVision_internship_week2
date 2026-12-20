const API_URL = 'http://localhost:5000/api/notes';

const COLOR_THEMES = {
  '#FEF3C7': {
    name: 'Amber',
    accent: '#F59E0B',
    tint: 'rgba(245, 158, 11, 0.11)',
    border: 'rgba(245, 158, 11, 0.27)',
    glow: 'rgba(245, 158, 11, 0.18)',
  },
  '#D1FAE5': {
    name: 'Mint',
    accent: '#10B981',
    tint: 'rgba(16, 185, 129, 0.11)',
    border: 'rgba(16, 185, 129, 0.27)',
    glow: 'rgba(16, 185, 129, 0.18)',
  },
  '#E0F2FE': {
    name: 'Sky',
    accent: '#0EA5E9',
    tint: 'rgba(14, 165, 233, 0.11)',
    border: 'rgba(14, 165, 233, 0.27)',
    glow: 'rgba(14, 165, 233, 0.18)',
  },
  '#EDE9FE': {
    name: 'Lavender',
    accent: '#8B5CF6',
    tint: 'rgba(139, 92, 246, 0.12)',
    border: 'rgba(139, 92, 246, 0.28)',
    glow: 'rgba(139, 92, 246, 0.18)',
  },
  '#FFE4E6': {
    name: 'Rose',
    accent: '#F43F5E',
    tint: 'rgba(244, 63, 94, 0.11)',
    border: 'rgba(244, 63, 94, 0.27)',
    glow: 'rgba(244, 63, 94, 0.18)',
  },
};

const DEFAULT_COLOR = '#FEF3C7';

// Application State
let notes = [];
let searchQuery = '';
let activeColorFilter = 'all';
let editingNoteId = null;
let selectedColor = DEFAULT_COLOR;
let pendingDeleteId = null;

// DOM Elements
const noteCountLabel = document.getElementById('noteCountLabel');
const totalStat = document.getElementById('totalStat');
const pinnedStat = document.getElementById('pinnedStat');
const pinnedStatText = document.getElementById('pinnedStatText');

const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearchBtn');
const searchKbd = document.getElementById('searchKbd');

const newNoteBtn = document.getElementById('newNoteBtn');
const emptyNewNoteBtn = document.getElementById('emptyNewNoteBtn');
const retryBtn = document.getElementById('retryBtn');
const resetFiltersBtn = document.getElementById('resetFiltersBtn');
const colorFilterButtons = document.querySelectorAll('[data-filter]');

const toolbar = document.getElementById('toolbar');
const loadingState = document.getElementById('loadingState');
const errorState = document.getElementById('errorState');
const errorMessage = document.getElementById('errorMessage');
const emptyState = document.getElementById('emptyState');
const noResultsState = document.getElementById('noResultsState');
const noResultsText = document.getElementById('noResultsText');
const notesWrapper = document.getElementById('notesWrapper');
const pinnedSection = document.getElementById('pinnedSection');
const pinnedGrid = document.getElementById('pinnedGrid');
const pinnedCount = document.getElementById('pinnedCount');
const otherSection = document.getElementById('otherSection');
const otherHeading = document.getElementById('otherHeading');
const otherGrid = document.getElementById('otherGrid');
const otherCount = document.getElementById('otherCount');

// Note Modal Elements
const noteModal = document.getElementById('noteModal');
const modalAccentBar = document.getElementById('modalAccentBar');
const modalTitle = document.getElementById('modalTitle');
const modalSubtitle = document.getElementById('modalSubtitle');
const closeModalBtn = document.getElementById('closeModalBtn');
const cancelModalBtn = document.getElementById('cancelModalBtn');
const noteForm = document.getElementById('noteForm');
const noteTitleInput = document.getElementById('noteTitleInput');
const noteContentInput = document.getElementById('noteContentInput');
const charCount = document.getElementById('charCount');
const swatchButtons = document.querySelectorAll('#colorSwatches .swatch');
const notePinInput = document.getElementById('notePinInput');
const formError = document.getElementById('formError');
const saveNoteBtn = document.getElementById('saveNoteBtn');
const saveSpinner = document.getElementById('saveSpinner');
const saveBtnText = document.getElementById('saveBtnText');

// Delete Modal Elements
const deleteModal = document.getElementById('deleteModal');
const deleteNoteName = document.getElementById('deleteNoteName');
const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
const deleteSpinner = document.getElementById('deleteSpinner');

const toastContainer = document.getElementById('toastContainer');

// Helpers
const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const normalizeColor = (color) => {
  if (!color || typeof color !== 'string') return DEFAULT_COLOR;
  const upper = color.trim().toUpperCase();
  return COLOR_THEMES[upper] ? upper : DEFAULT_COLOR;
};

const getTheme = (color) => COLOR_THEMES[normalizeColor(color)];

const formatRelativeDate = (isoString) => {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';

  const diffMs = Date.now() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 45) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
};

const formatFullDate = (isoString) => {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};

const sortNotes = (list) =>
  [...list].sort((a, b) => {
    if (Boolean(b.isPinned) !== Boolean(a.isPinned)) {
      return Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned));
    }
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

// Toast Notifications
const TOAST_ICONS = {
  success:
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>',
  info:
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>',
  warning:
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>',
  danger:
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>',
};

const showToast = (message, type = 'success') => {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span class="toast-icon" aria-hidden="true">${TOAST_ICONS[type] || TOAST_ICONS.info}</span>
    <span>${escapeHtml(message)}</span>
  `;

  let removed = false;
  const dismiss = () => {
    if (removed) return;
    removed = true;
    toast.classList.add('toast-exit');
    setTimeout(() => toast.remove(), 220);
  };

  toast.addEventListener('click', dismiss);
  toastContainer.appendChild(toast);
  setTimeout(dismiss, 3200);
};

// State Visibility Helper
const setViewState = (state) => {
  loadingState.classList.toggle('hidden', state !== 'loading');
  errorState.classList.toggle('hidden', state !== 'error');
  emptyState.classList.toggle('hidden', state !== 'empty');
  noResultsState.classList.toggle('hidden', state !== 'no-results');
  notesWrapper.classList.toggle('hidden', state !== 'notes');
  toolbar.classList.toggle('hidden', state === 'error' || state === 'loading');
};

// Rendering
const createNoteCard = (note, index) => {
  const theme = getTheme(note.color);
  const card = document.createElement('article');
  card.className = 'note-card';
  card.style.setProperty('--note-accent', theme.accent);
  card.style.setProperty('--note-tint', theme.tint);
  card.style.setProperty('--note-border', theme.border);
  card.style.setProperty('--note-glow', theme.glow);
  card.style.animationDelay = `${Math.min(index * 35, 210)}ms`;
  card.dataset.id = note._id;

  const updatedOrCreated = note.updatedAt || note.createdAt;
  const pinLabel = note.isPinned ? 'Unpin note' : 'Pin note';

  card.innerHTML = `
    <div class="note-card-top">
      <span class="note-tag">
        <span class="note-tag-dot" aria-hidden="true"></span>
        ${escapeHtml(theme.name)}
      </span>
      ${
        note.isPinned
          ? `<span class="pin-badge">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M16 3H8a1 1 0 0 0-.707 1.707L9 6.414V12l-2.293 2.293A1 1 0 0 0 7.414 16H11v5a1 1 0 1 0 2 0v-5h3.586a1 1 0 0 0 .707-1.707L15 12V6.414l1.707-1.707A1 1 0 0 0 16 3z"></path>
              </svg>
              Pinned
            </span>`
          : ''
      }
    </div>
    <h3 class="note-title">${escapeHtml(note.title)}</h3>
    <p class="note-content">${escapeHtml(note.content)}</p>
    <div class="note-footer">
      <span class="note-date" title="${escapeHtml(formatFullDate(updatedOrCreated))}">
        ${escapeHtml(formatRelativeDate(updatedOrCreated))}
      </span>
      <div class="note-actions">
        <button type="button" class="card-action-btn pin-btn ${note.isPinned ? 'is-pinned' : ''}" data-action="pin" aria-label="${pinLabel}" title="${pinLabel}">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="${note.isPinned ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 17v5"></path>
            <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 1 1 0 0 0 1-1V4a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v1a1 1 0 0 0 1 1 1 1 0 0 1 1 1z"></path>
          </svg>
        </button>
        <button type="button" class="card-action-btn edit-btn" data-action="edit" aria-label="Edit note" title="Edit note">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 20h9"></path>
            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
          </svg>
        </button>
        <button type="button" class="card-action-btn delete-btn" data-action="delete" aria-label="Delete note" title="Delete note">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
            <path d="M10 11v6"></path>
            <path d="M14 11v6"></path>
          </svg>
        </button>
      </div>
    </div>
  `;

  card.addEventListener('click', (event) => {
    const actionBtn = event.target.closest('[data-action]');
    if (actionBtn) {
      event.stopPropagation();
      const action = actionBtn.dataset.action;
      if (action === 'pin') togglePinNote(note);
      if (action === 'edit') openEditModal(note);
      if (action === 'delete') openDeleteModal(note);
      return;
    }
    openEditModal(note);
  });

  return card;
};

const updateStats = () => {
  const total = notes.length;
  const pinned = notes.filter((note) => note.isPinned).length;

  totalStat.textContent = `${total} ${total === 1 ? 'note' : 'notes'}`;
  noteCountLabel.textContent =
    total === 0 ? 'Personal workspace' : `${total} ${total === 1 ? 'note' : 'notes'} saved`;

  if (pinned > 0) {
    pinnedStat.classList.remove('hidden');
    pinnedStatText.textContent = `${pinned} pinned`;
  } else {
    pinnedStat.classList.add('hidden');
  }
};

const renderNotes = () => {
  updateStats();

  if (notes.length === 0) {
    setViewState('empty');
    return;
  }

  const query = searchQuery.trim().toLowerCase();
  const filtered = notes.filter((note) => {
    const matchesSearch =
      !query ||
      note.title.toLowerCase().includes(query) ||
      note.content.toLowerCase().includes(query);

    const matchesColor =
      activeColorFilter === 'all' || normalizeColor(note.color) === activeColorFilter;

    return matchesSearch && matchesColor;
  });

  if (filtered.length === 0) {
    if (query && activeColorFilter !== 'all') {
      noResultsText.textContent = `No ${getTheme(activeColorFilter).name.toLowerCase()} notes match "${searchQuery.trim()}".`;
    } else if (query) {
      noResultsText.textContent = `No notes match "${searchQuery.trim()}". Try a different keyword.`;
    } else {
      noResultsText.textContent = `No ${getTheme(activeColorFilter).name.toLowerCase()} notes yet.`;
    }
    setViewState('no-results');
    return;
  }

  const pinnedNotes = filtered.filter((note) => note.isPinned);
  const otherNotes = filtered.filter((note) => !note.isPinned);

  pinnedGrid.innerHTML = '';
  otherGrid.innerHTML = '';

  if (pinnedNotes.length > 0) {
    pinnedSection.classList.remove('hidden');
    pinnedCount.textContent = String(pinnedNotes.length);
    pinnedNotes.forEach((note, index) => {
      pinnedGrid.appendChild(createNoteCard(note, index));
    });
  } else {
    pinnedSection.classList.add('hidden');
  }

  if (otherNotes.length > 0) {
    otherSection.classList.remove('hidden');
    otherHeading.classList.toggle('hidden', pinnedNotes.length === 0);
    otherCount.textContent = String(otherNotes.length);
    otherNotes.forEach((note, index) => {
      otherGrid.appendChild(createNoteCard(note, index));
    });
  } else {
    otherSection.classList.add('hidden');
  }

  setViewState('notes');
};

// API Operations
const fetchNotes = async () => {
  setViewState('loading');
  try {
    const response = await fetch(API_URL);
    if (!response.ok) {
      throw new Error(`Server responded with status ${response.status}`);
    }
    const data = await response.json();
    notes = sortNotes(Array.isArray(data) ? data : []);
    renderNotes();
  } catch (error) {
    console.error('Failed to fetch notes:', error);
    errorMessage.innerHTML =
      'Make sure the backend server is running at <code>http://localhost:5000</code> and MongoDB is connected.';
    setViewState('error');
  }
};

const togglePinNote = async (note) => {
  const nextPinned = !note.isPinned;
  try {
    const response = await fetch(`${API_URL}/${note._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPinned: nextPinned }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || 'Could not update pin status');
    }

    notes = sortNotes(notes.map((item) => (item._id === note._id ? data : item)));
    renderNotes();
    showToast(nextPinned ? 'Note pinned to top' : 'Note unpinned', 'info');
  } catch (error) {
    showToast(error.message || 'Failed to update note', 'danger');
  }
};

// Modal Controls
const updateSelectedSwatch = (color) => {
  selectedColor = normalizeColor(color);
  const theme = getTheme(selectedColor);
  modalAccentBar.style.background = theme.accent;

  swatchButtons.forEach((btn) => {
    const isActive = btn.dataset.color.toUpperCase() === selectedColor;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-checked', String(isActive));
  });
};

const updateCharCount = () => {
  const len = noteContentInput.value.length;
  charCount.textContent = `${len} ${len === 1 ? 'char' : 'chars'}`;
};

const openCreateModal = () => {
  editingNoteId = null;
  modalTitle.textContent = 'New Note';
  modalSubtitle.textContent = 'Write down something worth keeping.';
  saveBtnText.textContent = 'Create Note';
  noteTitleInput.value = '';
  noteContentInput.value = '';
  notePinInput.checked = false;
  formError.classList.add('hidden');
  updateSelectedSwatch(activeColorFilter !== 'all' ? activeColorFilter : DEFAULT_COLOR);
  updateCharCount();

  noteModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  setTimeout(() => noteTitleInput.focus(), 50);
};

const openEditModal = (note) => {
  editingNoteId = note._id;
  modalTitle.textContent = 'Edit Note';
  modalSubtitle.textContent = 'Update details, color accent, or pin status.';
  saveBtnText.textContent = 'Save Changes';
  noteTitleInput.value = note.title;
  noteContentInput.value = note.content;
  notePinInput.checked = Boolean(note.isPinned);
  formError.classList.add('hidden');
  updateSelectedSwatch(note.color);
  updateCharCount();

  noteModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  setTimeout(() => noteTitleInput.focus(), 50);
};

const closeNoteModal = () => {
  noteModal.classList.add('hidden');
  document.body.style.overflow = '';
  editingNoteId = null;
};

const setFormLoading = (isLoading) => {
  saveNoteBtn.disabled = isLoading;
  cancelModalBtn.disabled = isLoading;
  saveSpinner.classList.toggle('hidden', !isLoading);
  saveBtnText.textContent = isLoading
    ? editingNoteId
      ? 'Saving...'
      : 'Creating...'
    : editingNoteId
      ? 'Save Changes'
      : 'Create Note';
};

const handleNoteSubmit = async (event) => {
  event.preventDefault();
  formError.classList.add('hidden');

  const title = noteTitleInput.value.trim();
  const content = noteContentInput.value.trim();
  const isPinned = notePinInput.checked;

  if (!title) {
    formError.textContent = 'Please enter a title for your note.';
    formError.classList.remove('hidden');
    noteTitleInput.focus();
    return;
  }

  if (!content) {
    formError.textContent = 'Please write some content for your note.';
    formError.classList.remove('hidden');
    noteContentInput.focus();
    return;
  }

  const payload = {
    title,
    content: noteContentInput.value,
    color: selectedColor,
    isPinned,
  };

  setFormLoading(true);
  try {
    const isEditing = Boolean(editingNoteId);
    const response = await fetch(isEditing ? `${API_URL}/${editingNoteId}` : API_URL, {
      method: isEditing ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong. Please try again.');
    }

    if (isEditing) {
      notes = sortNotes(notes.map((item) => (item._id === editingNoteId ? data : item)));
      showToast('Note updated', 'info');
    } else {
      notes = sortNotes([data, ...notes]);
      showToast('Note created', 'success');
    }

    closeNoteModal();
    renderNotes();
  } catch (error) {
    formError.textContent = error.message || 'Unable to save note. Check server connection.';
    formError.classList.remove('hidden');
  } finally {
    setFormLoading(false);
  }
};

// Delete Confirmation Modal
const openDeleteModal = (note) => {
  pendingDeleteId = note._id;
  deleteNoteName.textContent = `"${note.title}"`;
  deleteModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  setTimeout(() => confirmDeleteBtn.focus(), 50);
};

const closeDeleteModal = () => {
  deleteModal.classList.add('hidden');
  document.body.style.overflow = '';
  pendingDeleteId = null;
};

const confirmDelete = async () => {
  if (!pendingDeleteId) return;

  confirmDeleteBtn.disabled = true;
  cancelDeleteBtn.disabled = true;
  deleteSpinner.classList.remove('hidden');

  try {
    const response = await fetch(`${API_URL}/${pendingDeleteId}`, {
      method: 'DELETE',
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || 'Failed to delete note');
    }

    notes = notes.filter((note) => note._id !== pendingDeleteId);
    closeDeleteModal();
    renderNotes();
    showToast('Note deleted', 'danger');
  } catch (error) {
    showToast(error.message || 'Could not delete note', 'danger');
    closeDeleteModal();
  } finally {
    confirmDeleteBtn.disabled = false;
    cancelDeleteBtn.disabled = false;
    deleteSpinner.classList.add('hidden');
  }
};

// Event Listeners
newNoteBtn.addEventListener('click', openCreateModal);
emptyNewNoteBtn.addEventListener('click', openCreateModal);
retryBtn.addEventListener('click', fetchNotes);

closeModalBtn.addEventListener('click', closeNoteModal);
cancelModalBtn.addEventListener('click', closeNoteModal);
noteModal.addEventListener('click', (event) => {
  if (event.target === noteModal) closeNoteModal();
});

cancelDeleteBtn.addEventListener('click', closeDeleteModal);
confirmDeleteBtn.addEventListener('click', confirmDelete);
deleteModal.addEventListener('click', (event) => {
  if (event.target === deleteModal) closeDeleteModal();
});

noteForm.addEventListener('submit', handleNoteSubmit);
noteContentInput.addEventListener('input', updateCharCount);

swatchButtons.forEach((btn) => {
  btn.addEventListener('click', () => updateSelectedSwatch(btn.dataset.color));
});

// Live Search
const updateSearchUI = () => {
  const hasQuery = searchInput.value.length > 0;
  clearSearchBtn.classList.toggle('hidden', !hasQuery);
  searchKbd.classList.toggle('hidden', hasQuery);
};

searchInput.addEventListener('input', () => {
  searchQuery = searchInput.value;
  updateSearchUI();
  renderNotes();
});

clearSearchBtn.addEventListener('click', () => {
  searchInput.value = '';
  searchQuery = '';
  updateSearchUI();
  renderNotes();
  searchInput.focus();
});

// Color Filters
colorFilterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    activeColorFilter = btn.dataset.filter;
    colorFilterButtons.forEach((item) => item.classList.toggle('active', item === btn));
    renderNotes();
  });
});

resetFiltersBtn.addEventListener('click', () => {
  searchInput.value = '';
  searchQuery = '';
  activeColorFilter = 'all';
  colorFilterButtons.forEach((item) => {
    item.classList.toggle('active', item.dataset.filter === 'all');
  });
  updateSearchUI();
  renderNotes();
});

// Keyboard Shortcuts
document.addEventListener('keydown', (event) => {
  const isNoteModalOpen = !noteModal.classList.contains('hidden');
  const isDeleteModalOpen = !deleteModal.classList.contains('hidden');
  const isTyping = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName);

  if (event.key === 'Escape') {
    if (isDeleteModalOpen) closeDeleteModal();
    else if (isNoteModalOpen) closeNoteModal();
    else if (searchInput.value) {
      searchInput.value = '';
      searchQuery = '';
      updateSearchUI();
      renderNotes();
    }
    return;
  }

  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    searchInput.focus();
    searchInput.select();
    return;
  }

  if (!isNoteModalOpen && !isDeleteModalOpen && !isTyping) {
    if (event.key === '/') {
      event.preventDefault();
      searchInput.focus();
    } else if (event.key.toLowerCase() === 'n') {
      event.preventDefault();
      openCreateModal();
    }
  }
});

// Initialize
fetchNotes();
