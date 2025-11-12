// API Configuration
const API_BASE_URL = 'http://localhost:3000';
const WEATHER_API_URL = 'https://wttr.in';

// Navigation
document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initWeather();
  initAlumnoForm();
  initListadoAlumnos();
  initEditModal();
});

// Navigation between sections
function initNavigation() {
  const navLinks = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('.section');

  navLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = link.getAttribute('href').substring(1);

      // Remove active class from all links and sections
      navLinks.forEach((l) => l.classList.remove('active'));
      sections.forEach((s) => s.classList.remove('active'));

      // Add active class to clicked link and corresponding section
      link.classList.add('active');
      document.getElementById(targetId).classList.add('active');

      // Load data if navigating to listado
      if (targetId === 'listado-alumnos') {
        loadAlumnos();
      }
    });
  });
}

// Weather Widget
function initWeather() {
  const searchBtn = document.getElementById('searchBtn');
  const citySearch = document.getElementById('citySearch');

  // Load default city (Buenos Aires)
  loadWeather('Buenos Aires');

  searchBtn.addEventListener('click', () => {
    const city = citySearch.value.trim();
    if (city) {
      loadWeather(city);
    }
  });

  citySearch.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      const city = citySearch.value.trim();
      if (city) {
        loadWeather(city);
      }
    }
  });
}

async function loadWeather(city) {
  const weatherDisplay = document.getElementById('weatherDisplay');
  weatherDisplay.innerHTML = '<div class="loading">Cargando clima...</div>';

  try {
    // Using wttr.in free weather API - no API key required
    const response = await fetch(
      `${WEATHER_API_URL}/${encodeURIComponent(city)}?format=j1`
    );

    if (!response.ok) {
      throw new Error('Ciudad no encontrada');
    }

    const data = await response.json();
    const current = data.current_condition[0];
    const location = data.nearest_area[0];

    // Get Spanish weather description
    const weatherDesc =
      current.lang_es?.[0]?.value || current.weatherDesc[0].value;

    weatherDisplay.innerHTML = `
            <div class="weather-info">
                <h3>${location.areaName[0].value}, ${location.country[0].value}</h3>
                <div class="temp">${current.temp_C}°C</div>
                <div class="condition">${weatherDesc}</div>
                <div class="details">
                    <p>Sensación térmica: ${current.FeelsLikeC}°C</p>
                    <p>Humedad: ${current.humidity}%</p>
                    <p>Viento: ${current.windspeedKmph} km/h</p>
                    <p>Presión: ${current.pressure} hPa</p>
                </div>
            </div>
        `;
  } catch (error) {
    weatherDisplay.innerHTML = `
            <div class="error">
                <p>Error al cargar el clima: ${error.message}</p>
            </div>
        `;
  }
}

// Alumno Form
function initAlumnoForm() {
  const form = document.getElementById('alumnoForm');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Clear previous error messages
    clearFormErrors();

    const formData = {
      name: document.getElementById('nombre').value.trim(),
      lastName: document.getElementById('apellido').value.trim(),
      email: document.getElementById('email').value.trim(),
      dni: document.getElementById('dni').value.trim(),
    };

    // Client-side validation
    if (!validateAlumnoForm(formData)) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const messageDiv = document.getElementById('formMessage');

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al guardar el alumno');
      }

      const newAlumno = await response.json();

      messageDiv.className = 'message success';
      messageDiv.textContent = 'Alumno guardado exitosamente!';
      messageDiv.style.display = 'block';

      form.reset();

      setTimeout(() => {
        messageDiv.style.display = 'none';
      }, 3000);
    } catch (error) {
      const messageDiv = document.getElementById('formMessage');
      messageDiv.className = 'message error';
      messageDiv.textContent = `Error: ${error.message}`;
      messageDiv.style.display = 'block';
    }
  });
}

function validateAlumnoForm(data) {
  let isValid = true;

  // Validate name
  if (!data.name || data.name.length < 2) {
    showFieldError('nombre', 'El nombre debe tener al menos 2 caracteres');
    isValid = false;
  }

  // Validate lastName
  if (!data.lastName || data.lastName.length < 2) {
    showFieldError('apellido', 'El apellido debe tener al menos 2 caracteres');
    isValid = false;
  }

  // Validate email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!data.email || !emailRegex.test(data.email)) {
    showFieldError('email', 'Ingrese un email válido');
    isValid = false;
  }

  // Validate DNI
  if (!data.dni || data.dni.length < 7) {
    showFieldError('dni', 'El DNI debe tener al menos 7 caracteres');
    isValid = false;
  }

  return isValid;
}

function showFieldError(fieldId, message) {
  const errorSpan = document.getElementById(`${fieldId}-error`);
  const inputField = document.getElementById(fieldId);

  errorSpan.textContent = message;
  errorSpan.style.display = 'block';
  inputField.classList.add('error-input');
}

function clearFormErrors() {
  const errorMessages = document.querySelectorAll('.error-message');
  const errorInputs = document.querySelectorAll('.error-input');

  errorMessages.forEach((error) => {
    error.textContent = '';
    error.style.display = 'none';
  });

  errorInputs.forEach((input) => {
    input.classList.remove('error-input');
  });
}

// Listado de Alumnos
function initListadoAlumnos() {
  const refreshBtn = document.getElementById('refreshBtn');

  refreshBtn.addEventListener('click', () => {
    loadAlumnos();
  });
}

async function loadAlumnos() {
  const tableBody = document.getElementById('alumnosTableBody');
  tableBody.innerHTML =
    '<tr><td colspan="6" class="loading">Cargando alumnos...</td></tr>';

  try {
    const response = await fetch(`${API_BASE_URL}/users`);

    if (!response.ok) {
      throw new Error('Error al cargar los alumnos');
    }

    const alumnos = await response.json();

    if (alumnos.length === 0) {
      tableBody.innerHTML =
        '<tr><td colspan="6" class="no-data">No hay alumnos registrados</td></tr>';
      return;
    }

    tableBody.innerHTML = alumnos
      .map(
        (alumno) => `
            <tr>
                <td>${alumno.name}</td>
                <td>${alumno.lastName}</td>
                <td>${alumno.email}</td>
                <td>${alumno.dni}</td>
                <td>${formatDate(alumno.createdAt)}</td>
                <td class="actions">
                    <button class="btn btn-small btn-edit" onclick="editAlumno('${
                      alumno.id
                    }')">Editar</button>
                    <button class="btn btn-small btn-delete" onclick="deleteAlumno('${
                      alumno.id
                    }', '${alumno.name} ${alumno.lastName}')">Eliminar</button>
                </td>
            </tr>
        `
      )
      .join('');
  } catch (error) {
    tableBody.innerHTML = `<tr><td colspan="6" class="error">Error: ${error.message}</td></tr>`;
  }
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('es-AR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Edit Modal
let currentEditId = null;

function initEditModal() {
  const modal = document.getElementById('editModal');
  const closeBtn = document.querySelector('.close');
  const cancelBtn = document.getElementById('cancelEdit');
  const editForm = document.getElementById('editForm');

  closeBtn.addEventListener('click', () => {
    modal.style.display = 'none';
  });

  cancelBtn.addEventListener('click', () => {
    modal.style.display = 'none';
  });

  window.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.style.display = 'none';
    }
  });

  editForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveEditAlumno();
  });
}

async function editAlumno(id) {
  const modal = document.getElementById('editModal');
  currentEditId = id;

  try {
    const response = await fetch(`${API_BASE_URL}/users/${id}`);

    if (!response.ok) {
      throw new Error('Error al cargar el alumno');
    }

    const alumno = await response.json();

    document.getElementById('editId').value = alumno.id;
    document.getElementById('editNombre').value = alumno.name;
    document.getElementById('editApellido').value = alumno.lastName;
    document.getElementById('editEmail').value = alumno.email;
    document.getElementById('editDni').value = alumno.dni;

    modal.style.display = 'block';
  } catch (error) {
    alert(`Error: ${error.message}`);
  }
}

async function saveEditAlumno() {
  const formData = {
    name: document.getElementById('editNombre').value.trim(),
    lastName: document.getElementById('editApellido').value.trim(),
    email: document.getElementById('editEmail').value.trim(),
    dni: document.getElementById('editDni').value.trim(),
  };

  try {
    const response = await fetch(`${API_BASE_URL}/users/${currentEditId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(formData),
    });

    const messageDiv = document.getElementById('editMessage');

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Error al actualizar el alumno');
    }

    messageDiv.className = 'message success';
    messageDiv.textContent = 'Alumno actualizado exitosamente!';
    messageDiv.style.display = 'block';

    setTimeout(() => {
      document.getElementById('editModal').style.display = 'none';
      messageDiv.style.display = 'none';
      loadAlumnos();
    }, 1500);
  } catch (error) {
    const messageDiv = document.getElementById('editMessage');
    messageDiv.className = 'message error';
    messageDiv.textContent = `Error: ${error.message}`;
    messageDiv.style.display = 'block';
  }
}

async function deleteAlumno(id, name) {
  if (!confirm(`¿Está seguro que desea eliminar al alumno ${name}?`)) {
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/users/${id}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      throw new Error('Error al eliminar el alumno');
    }

    alert('Alumno eliminado exitosamente');
    loadAlumnos();
  } catch (error) {
    alert(`Error: ${error.message}`);
  }
}
