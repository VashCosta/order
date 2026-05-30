// API Base URL
const API_URL = '/api/orders';

// Check if running on GitHub Pages
const isGitHubPages = window.location.hostname.includes('github.io');

// Local storage mock database for GitHub Pages deployment
const mockDB = {
    getOrders() {
        const data = localStorage.getItem('food_orders');
        return data ? JSON.parse(data) : [];
    },
    saveOrders(orders) {
        localStorage.setItem('food_orders', JSON.stringify(orders));
    },
    getOrder(id) {
        return this.getOrders().find(o => o.id === Number(id));
    },
    createOrder(order) {
        const orders = this.getOrders();
        order.id = orders.length > 0 ? Math.max(...orders.map(o => o.id)) + 1 : 1;
        orders.push(order);
        this.saveOrders(orders);
        return order;
    },
    updateOrder(id, updatedData) {
        const orders = this.getOrders();
        const idx = orders.findIndex(o => o.id === Number(id));
        if (idx !== -1) {
            orders[idx] = { ...orders[idx], ...updatedData, id: Number(id) };
            this.saveOrders(orders);
            return orders[idx];
        }
        throw new Error('Order not found');
    },
    deleteOrder(id) {
        const orders = this.getOrders();
        const filtered = orders.filter(o => o.id !== Number(id));
        this.saveOrders(filtered);
    }
};

// DOM Elements
const views = {
    home: document.getElementById('home-view'),
    form: document.getElementById('form-view'),
    success: document.getElementById('success-view'),
    table: document.getElementById('table-view')
};

const backgrounds = {
    home: document.getElementById('bg-home'),
    form: document.getElementById('bg-form'),
    success: document.getElementById('bg-success'),
    table: document.getElementById('bg-table')
};

const formElements = {
    form: document.getElementById('order-form'),
    title: document.getElementById('form-title'),
    id: document.getElementById('order-id'),
    name: document.getElementById('order-name'),
    food: document.getElementById('order-food'),
    quantity: document.getElementById('order-quantity'),
    address: document.getElementById('order-address'),
    submitBtn: document.getElementById('btn-form-submit')
};

const tableBody = document.getElementById('orders-table-body');
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');
const successMessageText = document.getElementById('success-message');

/**
 * Switch views and trigger background crossfades.
 * @param {string} targetView - Target view id ('home', 'form', 'success', 'table')
 * @param {string} [mode] - Optional mode ('create', 'update', 'update-hint', 'delete-hint')
 */
function navigateTo(targetView, mode = '') {
    // 1. Switch background layers
    Object.keys(backgrounds).forEach(bgKey => {
        if (bgKey === targetView) {
            backgrounds[bgKey].classList.add('active-bg');
        } else {
            backgrounds[bgKey].classList.remove('active-bg');
        }
    });

    // 2. Switch view content sections with simple delay for smooth experience
    Object.keys(views).forEach(viewKey => {
        if (viewKey === targetView) {
            views[viewKey].classList.add('active-view');
        } else {
            views[viewKey].classList.remove('active-view');
        }
    });

    // 3. Process View Actions
    if (targetView === 'form') {
        if (mode === 'create') {
            formElements.form.reset();
            formElements.id.value = '';
            formElements.title.textContent = 'Food Order';
            formElements.submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Place Order';
        } else if (mode === 'update') {
            formElements.title.textContent = 'Update Food Order';
            formElements.submitBtn.innerHTML = '<i class="fa-solid fa-save"></i> Update Order';
        }
    } else if (targetView === 'table') {
        loadOrders();
        if (mode === 'update-hint') {
            showToast('Click Update on any order row below to edit it.', false);
        } else if (mode === 'delete-hint') {
            showToast('Click Delete on any order row below to remove it.', true);
        }
    }
}

/**
 * Fetch and load orders from the database into the dashboard table.
 */
async function loadOrders() {
    try {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center" style="padding: 30px; color: #64748b;">
                    <i class="fa-solid fa-spinner fa-spin" style="font-size: 1.5rem; margin-bottom: 10px; display: block;"></i>
                    Loading orders...
                </td>
            </tr>
        `;

        let orders;
        if (isGitHubPages) {
            orders = mockDB.getOrders();
        } else {
            const response = await fetch(API_URL);
            if (!response.ok) throw new Error('Failed to load database records.');
            orders = await response.json();
        }
        
        if (orders.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center" style="padding: 40px; color: #64748b;">
                        <i class="fa-solid fa-utensils" style="font-size: 2rem; margin-bottom: 10px; display: block; color: #cbd5e1;"></i>
                        No active food orders found. Click "Add New Order" to start!
                    </td>
                </tr>
            `;
            return;
        }

        tableBody.innerHTML = '';
        orders.forEach(order => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${order.id}</strong></td>
                <td>${escapeHTML(order.name)}</td>
                <td><span class="food-tag food-${order.food.toLowerCase()}">${escapeHTML(order.food)}</span></td>
                <td>${order.quantity}</td>
                <td>${escapeHTML(order.address)}</td>
                <td class="text-center">
                    <div class="row-actions">
                        <button class="btn-row btn-row-edit" onclick="editOrder(${order.id})">
                            <i class="fa-solid fa-pen"></i> Update
                        </button>
                        <button class="btn-row btn-row-delete" onclick="deleteOrder(${order.id})">
                            <i class="fa-solid fa-trash"></i> Delete
                        </button>
                    </div>
                </td>
            `;
            tableBody.appendChild(tr);
        });

    } catch (error) {
        console.error(error);
        showToast(error.message, true);
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center" style="padding: 30px; color: var(--color-pink); font-weight: 600;">
                    <i class="fa-solid fa-circle-exclamation" style="font-size: 2rem; margin-bottom: 10px; display: block;"></i>
                    Error: Could not retrieve database records.
                </td>
            </tr>
        `;
    }
}

/**
 * Handle form submissions (both Create and Update)
 */
async function handleFormSubmit(event) {
    event.preventDefault();

    const id = formElements.id.value;
    const orderData = {
        name: formElements.name.value.trim(),
        food: formElements.food.value,
        quantity: parseInt(formElements.quantity.value),
        address: formElements.address.value.trim()
    };

    // Client-side validations
    if (!orderData.name || !orderData.food || !orderData.quantity || !orderData.address) {
        showToast('Please fill out all fields before submitting.', true);
        return;
    }

    if (orderData.quantity <= 0) {
        showToast('Quantity must be a positive number.', true);
        return;
    }

    const isUpdate = !!id;
    const url = isUpdate ? `${API_URL}/${id}` : API_URL;
    const method = isUpdate ? 'PUT' : 'POST';

    try {
        if (isGitHubPages) {
            if (isUpdate) {
                mockDB.updateOrder(id, orderData);
            } else {
                mockDB.createOrder(orderData);
            }
        } else {
            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(orderData)
            });

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(errText || 'An error occurred during submission.');
            }
        }

        // Set success message
        successMessageText.textContent = isUpdate 
            ? 'Order Updated Successfully!' 
            : 'Order Placed Successfully!';

        showToast(isUpdate ? 'Order successfully updated!' : 'New order successfully placed!', false);
        
        // Show success screen
        navigateTo('success');

    } catch (error) {
        console.error(error);
        showToast(error.message, true);
    }
}

/**
 * Fetch a single order by ID and switch to update form mode.
 * @param {number} id - Order ID
 */
async function editOrder(id) {
    try {
        let order;
        if (isGitHubPages) {
            order = mockDB.getOrder(id);
            if (!order) throw new Error('Could not fetch order data.');
        } else {
            const response = await fetch(`${API_URL}/${id}`);
            if (!response.ok) throw new Error('Could not fetch order data.');
            order = await response.json();
        }
        
        // Populate form inputs
        formElements.id.value = order.id;
        formElements.name.value = order.name;
        formElements.food.value = order.food;
        formElements.quantity.value = order.quantity;
        formElements.address.value = order.address;

        // Switch to form in update mode
        navigateTo('form', 'update');

    } catch (error) {
        console.error(error);
        showToast(error.message, true);
    }
}

/**
 * Delete a single order by ID
 * @param {number} id - Order ID
 */
async function deleteOrder(id) {
    if (!confirm(`Are you sure you want to cancel and delete order #${id}?`)) {
        return;
    }

    try {
        if (isGitHubPages) {
            mockDB.deleteOrder(id);
        } else {
            const response = await fetch(`${API_URL}/${id}`, {
                method: 'DELETE'
            });

            if (!response.ok) throw new Error('Could not delete the order.');
        }

        showToast(`Order #${id} has been deleted.`, true);
        loadOrders(); // Refresh table live

    } catch (error) {
        console.error(error);
        showToast(error.message, true);
    }
}

/**
 * Display toast notification message.
 * @param {string} message - Toast content
 * @param {boolean} isError - Error flag
 */
function showToast(message, isError = false) {
    toastMessage.textContent = message;
    
    // Reset classes to trigger progress bar restart
    toast.classList.remove('show');
    toast.classList.remove('error');
    void toast.offsetWidth; // Force reflow
    
    if (isError) {
        toast.classList.add('error');
    }
    toast.classList.add('show');

    // Automatically hide after 3.5 seconds
    if (window.toastTimeout) {
        clearTimeout(window.toastTimeout);
    }
    window.toastTimeout = setTimeout(() => {
        toast.classList.remove('show');
    }, 3500);
}

/**
 * Escapes HTML strings to avoid XSS injections.
 * @param {string} str - Unescaped string
 */
function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

/* ========================================================
   INTERACTIVE CANVAS PARTICLE ENGINE (GREATNESS DARK EFFECT)
   ======================================================== */

class ParticleEngine {
    constructor() {
        this.canvas = document.getElementById('particle-canvas');
        if (!this.canvas) return;
        this.ctx = this.canvas.getContext('2d');
        this.particles = [];
        this.sparkles = [];
        this.mouse = { x: null, y: null, active: false };
        this.colors = [
            'rgba(239, 35, 60, 0.65)',   // Fiery Red
            'rgba(255, 42, 95, 0.65)',   // Hot Pink
            'rgba(255, 255, 255, 0.85)',  // Twinkling White
            'rgba(219, 39, 119, 0.65)',  // Rose Magenta
            'rgba(245, 158, 11, 0.65)'   // Warm Gold
        ];
        
        this.init();
    }

    init() {
        this.resize();
        window.addEventListener('resize', () => this.resize());
        
        window.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
            this.mouse.active = true;
            
            // Spawn a few trail sparkles on mouse movement
            if (Math.random() < 0.4) {
                this.spawnSparkle(e.clientX, e.clientY);
            }
        });

        window.addEventListener('mouseleave', () => {
            this.mouse.x = null;
            this.mouse.y = null;
            this.mouse.active = false;
        });

        // Initialize background floating particles
        const count = Math.min(80, Math.floor((this.canvas.width * this.canvas.height) / 18000));
        for (let i = 0; i < count; i++) {
            this.particles.push(this.createParticle());
        }

        this.animate();
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    createParticle() {
        return {
            x: Math.random() * this.canvas.width,
            y: Math.random() * this.canvas.height,
            size: Math.random() * 2.2 + 0.8,
            speedX: (Math.random() - 0.5) * 0.3,
            speedY: (Math.random() - 0.5) * 0.3 - 0.15, // Drift slightly upwards
            color: this.colors[Math.floor(Math.random() * this.colors.length)]
        };
    }

    spawnSparkle(x, y) {
        this.sparkles.push({
            x: x,
            y: y,
            size: Math.random() * 2.5 + 1.2,
            speedX: (Math.random() - 0.5) * 1.2,
            speedY: (Math.random() - 0.5) * 1.2,
            color: this.colors[Math.floor(Math.random() * this.colors.length)].replace('0.35', '0.7'), // Brighter
            life: 1.0,
            decay: Math.random() * 0.02 + 0.015
        });
    }

    animate() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // 1. Draw floating particles
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            
            // Move particle
            p.x += p.speedX;
            p.y += p.speedY;

            // Mouse repulsion physics
            if (this.mouse.active && this.mouse.x !== null && this.mouse.y !== null) {
                const dx = this.mouse.x - p.x;
                const dy = this.mouse.y - p.y;
                const dist = Math.hypot(dx, dy);
                const maxDist = 120;
                
                if (dist < maxDist) {
                    const force = (maxDist - dist) / maxDist;
                    // Push away gently
                    p.x -= (dx / dist) * force * 1.5;
                    p.y -= (dy / dist) * force * 1.5;
                }
            }

            // Loop edges
            if (p.x < 0) p.x = this.canvas.width;
            if (p.x > this.canvas.width) p.x = 0;
            if (p.y < 0) p.y = this.canvas.height;
            if (p.y > this.canvas.height) p.y = this.canvas.height;

            // Draw particle
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fillStyle = p.color;
            this.ctx.fill();
        }

        // 2. Draw trail sparkles
        for (let i = this.sparkles.length - 1; i >= 0; i--) {
            const s = this.sparkles[i];
            s.x += s.speedX;
            s.y += s.speedY;
            s.life -= s.decay;

            if (s.life <= 0) {
                this.sparkles.splice(i, 1);
                continue;
            }

            this.ctx.beginPath();
            this.ctx.arc(s.x, s.y, s.size * s.life, 0, Math.PI * 2);
            this.ctx.fillStyle = s.color;
            this.ctx.fill();
        }

        requestAnimationFrame(() => this.animate());
    }
}

// Start Engine on page load
document.addEventListener('DOMContentLoaded', () => {
    new ParticleEngine();
});
