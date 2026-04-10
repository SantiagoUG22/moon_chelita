import * as THREE from 'three';

// --- Configuración de la Escena ---
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

// Cámara optimizada para pantallas verticales (como el iPhone)
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
// Alejar la cámara para que la luna se vea completa (radio de la luna es 2)
camera.position.z = 6;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
// Pixel ratio para pantallas Retina/OLED (imprescindible para iPhone)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
container.appendChild(renderer.domElement);

// --- La Luna ---
// Cargador de texturas
const textureLoader = new THREE.TextureLoader();
// Texturas de alta resolución desde un CDN confiable
const colorMapUrl = 'https://s3-us-west-2.amazonaws.com/s.cdpn.io/17271/lroc_color_poles_1k.jpg';
const bumpMapUrl = 'https://s3-us-west-2.amazonaws.com/s.cdpn.io/17271/ldem_3_8bit.jpg';

const geometry = new THREE.SphereGeometry(2, 64, 64);

// Usamos MeshStandardMaterial que reacciona bien a la luz direccional
const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0.05
});

// Cargar las texturas de forma asíncrona
textureLoader.load(colorMapUrl, (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    material.map = texture;
    material.needsUpdate = true;
});

textureLoader.load(bumpMapUrl, (texture) => {
    material.bumpMap = texture;
    // La escala del bump map define cuánta profundidad le damos a los cráteres
    material.bumpScale = 0.03;
    material.needsUpdate = true;
});

const moon = new THREE.Mesh(geometry, material);
// Pequeña inclinación inicial
moon.rotation.z = Math.PI / 8;
scene.add(moon);

// --- Estrellas de Fondo ---
const particlesGeometry = new THREE.BufferGeometry();
const particlesCount = 2000;
const posArray = new Float32Array(particlesCount * 3);

for(let i = 0; i < particlesCount * 3; i++) {
    // Esparcir aleatoriamente
    posArray[i] = (Math.random() - 0.5) * 20;
}

particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
const particlesMaterial = new THREE.PointsMaterial({
    size: 0.015,
    color: 0xffffff,
    transparent: true,
    opacity: 0.7
});

const particlesMesh = new THREE.Points(particlesGeometry, particlesMaterial);
scene.add(particlesMesh);

// --- Iluminación ---
// Luz ambiental tenue para el lado oscuro
const ambientLight = new THREE.AmbientLight(0xffffff, 0.02);
scene.add(ambientLight);

// Luz direccional fuerte que crea la fase de la luna y resalta los cráteres
const directionalLight = new THREE.DirectionalLight(0xffffff, 2.5);
directionalLight.position.set(4, 3, 3);
scene.add(directionalLight);

// --- Interactividad (Mouse & Giroscopio / Touch) ---
let mouseX = 0;
let mouseY = 0;
let targetX = 0;
let targetY = 0;
const windowHalfX = window.innerWidth / 2;
const windowHalfY = window.innerHeight / 2;

document.addEventListener('mousemove', (event) => {
    mouseX = (event.clientX - windowHalfX) * 0.001;
    mouseY = (event.clientY - windowHalfY) * 0.001;
});

// Soporte touch suave para móviles
document.addEventListener('touchmove', (event) => {
    if (event.touches.length > 0) {
        mouseX = (event.touches[0].clientX - windowHalfX) * 0.002;
        mouseY = (event.touches[0].clientY - windowHalfY) * 0.002;
    }
}, { passive: true });

// Soporte para giroscopio (efecto parallax nativo en móviles)
window.addEventListener('deviceorientation', (event) => {
    if (event.gamma && event.beta) {
        // gamma es de izquierda a derecha en grados
        mouseX = event.gamma * 0.015;
        // Limitar rotación para evitar flips extraños
        mouseY = Math.max(Math.min(event.beta - 45, 45), -45) * 0.015; 
    }
});

// --- Manejo de cambio de tamaño de ventana (Resize) ---
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    // Mantener la visualización súper nítida al rotar el dispositivo
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

// --- Bucle de Animación ---
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    
    const elapsedTime = clock.getElapsedTime();

    // Rotación base constante muy suave
    moon.rotation.y += 0.001;
    
    // Las estrellas rotan en dirección opuesta
    particlesMesh.rotation.y = -elapsedTime * 0.01;

    // Movimiento interactivo suavizado
    targetX = mouseX;
    targetY = mouseY;
    
    // Interpolación suave para añadir rotación a la actual (Efecto inercia/parallax)
    moon.rotation.x += 0.05 * (targetY - moon.rotation.x);
    // Añadimos el componente del mouse al efecto de giro natural
    moon.rotation.y += 0.05 * (targetX * 0.5);

    renderer.render(scene, camera);
}

animate();
