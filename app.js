const API_BASE_URL = 'http://localhost:8000/api';

function authHeaders() {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function getBooks() {
  const container = document.querySelector('#book-list');
  container.textContent = 'Memuat data...';

  try {
    const response = await fetch(`${API_BASE_URL}/books`, {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new Error('request gagal');

    const result = await response.json();
    const books = result.data || [];

    if (books.length === 0) {
      container.textContent = 'Belum ada buku di katalog.';
      return;
    }

    container.replaceChildren(...books.map((book) => {
      const item = document.createElement('div');
      item.className = 'book';

      if (book.file_url) {
        const img = document.createElement('img');
        img.src = book.file_url;
        img.alt = book.title;
        item.append(img);
      } else {
        const cover = document.createElement('div');
        cover.className = 'cover';
        cover.textContent = (book.title || '?').trim().charAt(0).toUpperCase();
        item.append(cover);
      }

      const text = document.createElement('div');
      text.className = 'meta';
      const title = document.createElement('strong');
      title.textContent = book.title;
      const author = document.createElement('span');
      author.textContent = book.author;
      const status = document.createElement('small');
      status.textContent = book.is_available ? 'Tersedia' : 'Sedang dipinjam';
      text.append(title, author, status);
      item.append(text);
      return item;
    }));
  } catch (error) {
    container.textContent = 'Gagal memuat data buku. Periksa koneksi atau server.';
  }
}

async function submitBook(event) {
  event.preventDefault();

  document.querySelectorAll('#book-form .error').forEach((el) => { el.textContent = ''; });
  document.querySelector('#form-status').textContent = '';

  const button = document.querySelector('#submit-btn');
  button.disabled = true;
  button.textContent = 'Mengirim...';

  try {
    const formData = new FormData(event.target);
    if (!formData.get('file_path')?.name) formData.delete('file_path');

    const response = await fetch(`${API_BASE_URL}/books`, {
      method: 'POST',
      headers: { Accept: 'application/json', ...authHeaders() },
      body: formData,
    });

    if (response.status === 422) {
      const result = await response.json();
      Object.entries(result.errors).forEach(([field, messages]) => {
        const errorEl = document.querySelector(`#error-${field}`);
        if (errorEl) errorEl.textContent = messages[0];
      });
      return;
    }

    if (response.status === 401 || response.status === 403) {
      document.querySelector('#form-error').textContent =
        'Belum login sebagai admin. Login dulu di form atas, lalu coba lagi.';
      return;
    }

    if (!response.ok) {
      document.querySelector('#form-error').textContent = 'Terjadi kesalahan pada server.';
      return;
    }

    event.target.reset();
    document.querySelector('#form-status').textContent = 'Buku berhasil ditambahkan.';
    getBooks();
  } catch (error) {
    document.querySelector('#form-error').textContent =
      'Gagal terhubung ke server. Pastikan backend berjalan dan CORS sudah benar.';
  } finally {
    button.disabled = false;
    button.textContent = 'Tambah Buku';
  }
}

async function login(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  document.querySelector('#login-error').textContent = '';
  document.querySelector('#login-status').textContent = 'Memproses login...';

  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        email: formData.get('email'),
        password: formData.get('password'),
      }),
    });

    if (response.status === 401) {
      document.querySelector('#login-status').textContent = '';
      document.querySelector('#login-error').textContent = 'Email atau password salah.';
      return;
    }
    if (!response.ok) throw new Error('login gagal');

    const result = await response.json();
    localStorage.setItem('token', result.data.token);
    document.querySelector('#login-status').textContent = 'Login berhasil, token tersimpan.';
  } catch (error) {
    document.querySelector('#login-status').textContent = '';
    document.querySelector('#login-error').textContent =
      'Gagal terhubung ke server. Pastikan backend berjalan dan CORS sudah benar.';
  }
}

async function logout() {
  try {
    await fetch(`${API_BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: { Accept: 'application/json', ...authHeaders() },
    });
  } catch (error) {
    // token tetap dihapus dari client di bawah
  }
  localStorage.removeItem('token');
  document.querySelector('#login-status').textContent = 'Sudah logout, token dihapus.';
}

document.querySelector('#book-form').addEventListener('submit', submitBook);
document.querySelector('#login-form').addEventListener('submit', login);
document.querySelector('#logout-btn').addEventListener('click', logout);
document.querySelector('#reload-btn').addEventListener('click', getBooks);

if (localStorage.getItem('token')) {
  document.querySelector('#login-status').textContent = 'Token tersimpan, sudah login.';
}

getBooks();
