/* ==========================================================================
   Platinum Gym JS Logic
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // Select Elements
    const menuToggle = document.getElementById('menuToggle');
    const navMenu = document.getElementById('navMenu');
    const creditCard = document.getElementById('creditCard');
    const miFormulario = document.getElementById('membershipForm');

    if (miFormulario) {
        miFormulario.addEventListener('submit', async (e) => {
            e.preventDefault();
            await window.handlePaymentSubmit(e);
        });
    }

    // Inputs
    const cardNumInput = document.getElementById('cardNumInput');
    const cardNameInput = document.getElementById('cardNameInput') || document.getElementById('nombre');
    const cardExpInput = document.getElementById('cardExpInput');
    const cardCvvInput = document.getElementById('cardCvvInput');

    // Card Labels
    const cardNumberLabel = document.getElementById('cardNumberLabel');
    const cardNameLabel = document.getElementById('cardNameLabel');
    const cardExpLabel = document.getElementById('cardExpLabel');
    const cardCvvLabel = document.getElementById('cardCvvLabel');

    /* --------------------------------------------------
       1. Mobile Menu Toggle
       -------------------------------------------------- */
    if (menuToggle && navMenu) {
        menuToggle.addEventListener('click', () => {
            menuToggle.classList.toggle('active');
            navMenu.classList.toggle('active');
        });

        // Close menu when clicking navigation links
        const navLinks = document.querySelectorAll('.nav-link, .nav-btn');
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                menuToggle.classList.remove('active');
                navMenu.classList.remove('active');
            });
        });
    }

    /* --------------------------------------------------
       2. Dynamic Interactive Credit Card (3D Tilt Effect)
       -------------------------------------------------- */
    if (creditCard) {
        creditCard.addEventListener('mousemove', (e) => {
            if (creditCard.classList.contains('flipped')) return;

            const rect = creditCard.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            const centerX = rect.width / 2;
            const centerY = rect.height / 2;

            const rotateX = ((y - centerY) / centerY) * -12;
            const rotateY = ((x - centerX) / centerX) * 12;

            const inner = creditCard.querySelector('.credit-card-preview-inner');
            if (inner) {
                inner.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
            }
        });

        creditCard.addEventListener('mouseleave', () => {
            const inner = creditCard.querySelector('.credit-card-preview-inner');
            if (inner && !creditCard.classList.contains('flipped')) {
                inner.style.transform = '';
            }
        });

        creditCard.addEventListener('click', (e) => {
            if (e.target.tagName !== 'INPUT') {
                creditCard.classList.toggle('flipped');
            }
        });
    }

    /* --------------------------------------------------
       3. Credit Card Form Inputs Formatting & Sync
       -------------------------------------------------- */
    if (cardNumInput && cardNumberLabel) {
        cardNumInput.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
            if (value.length > 16) value = value.slice(0, 16);

            let formatted = '';
            for (let i = 0; i < value.length; i++) {
                if (i > 0 && i % 4 === 0) {
                    formatted += ' ';
                }
                formatted += value[i];
            }

            e.target.value = formatted;
            cardNumberLabel.textContent = formatted || '•••• •••• •••• ••••';
        });
    }

    if (cardNameInput && cardNameLabel) {
        const syncName = (e) => {
            const value = e.target.value.toUpperCase();
            e.target.value = value;
            cardNameLabel.textContent = value || 'NOMBRE Y APELLIDO';
        };

        cardNameInput.addEventListener('input', syncName);

        const fullNameInput = document.getElementById('nombre');
        if (fullNameInput && fullNameInput !== cardNameInput) {
            fullNameInput.addEventListener('input', syncName);
        }
    }

    if (cardExpInput && cardExpLabel) {
        cardExpInput.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
            if (value.length > 4) value = value.slice(0, 4);

            if (value.length >= 2) {
                value = value.slice(0, 2) + '/' + value.slice(2);
            }

            e.target.value = value;
            cardExpLabel.textContent = value || 'MM/AA';
        });

        cardExpInput.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace' && e.target.value.length === 3) {
                e.target.value = e.target.value.slice(0, 2);
            }
        });
    }

    if (cardCvvInput && cardCvvLabel) {
        cardCvvInput.addEventListener('input', (e) => {
            let value = e.target.value.replace(/[^0-9]/g, '');
            if (value.length > 4) value = value.slice(0, 4);

            e.target.value = value;

            let stars = '•'.repeat(value.length);
            cardCvvLabel.textContent = stars || '•••';
        });

        cardCvvInput.addEventListener('focus', () => {
            if (creditCard) {
                creditCard.classList.add('flipped');
                const inner = creditCard.querySelector('.credit-card-preview-inner');
                if (inner) inner.style.transform = '';
            }
        });

        cardCvvInput.addEventListener('blur', () => {
            if (creditCard) {
                creditCard.classList.remove('flipped');
            }
        });
    }

    /* --------------------------------------------------
       4. Membership Plan Selector Listener
       -------------------------------------------------- */
    const selectElem = document.getElementById('plan') || document.getElementById('membershipPlan');
    if (selectElem) {
        selectElem.addEventListener('change', () => {
            window.updateSelectedPlanDetails();
        });

        window.updateSelectedPlanDetails();
    }

    /* --------------------------------------------------
       6. Scroll Reveal Observer
       -------------------------------------------------- */
    const revealElements = document.querySelectorAll('.reveal');
    if (revealElements.length > 0) {
        if ('IntersectionObserver' in window) {
            const revealObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('active');
                        revealObserver.unobserve(entry.target);
                    }
                });
            }, {
                threshold: 0.1,
                rootMargin: '0px 0px -40px 0px'
            });

            revealElements.forEach(element => {
                revealObserver.observe(element);
            });
        } else {
            revealElements.forEach(element => {
                element.classList.add('active');
            });
        }
    }

    /* --------------------------------------------------
       7. Close Modal Events (Click Outside / Escape Key)
       -------------------------------------------------- */
    const successModal = document.getElementById('successModal') || document.querySelector('.modal-overlay');
    if (successModal) {
        successModal.addEventListener('click', (e) => {
            if (e.target === successModal) {
                window.closeSuccessModal();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && successModal.classList.contains('active')) {
                window.closeSuccessModal();
            }
        });
    }
});

/* --------------------------------------------------
   GLOBAL FUNCTIONS & PRICING CONFIGURATION
   -------------------------------------------------- */

window.registrarNuevoUsuario = function(nombre, identificador, password, plan) {
    const usuarios = JSON.parse(localStorage.getItem('platinum_registered_users') || '[]');
    const existeIndice = usuarios.findIndex(u => u.identificador.toLowerCase() === identificador.toLowerCase());

    const usuarioObjeto = {
        nombre: nombre,
        identificador: identificador,
        password: password,
        plan: plan
    };

    if (existeIndice !== -1) {
        usuarios[existeIndice] = usuarioObjeto;
    } else {
        usuarios.push(usuarioObjeto);
    }

    localStorage.setItem('platinum_registered_users', JSON.stringify(usuarios));
};

const planPrices = {
    'steel': { name: 'Steel', price: 85.00 },
    'titanium': { name: 'Titanium', price: 160.00 },
    'platinum-vip': { name: 'Platinum VIP', price: 290.00 }
};

window.selectPlan = function(planId) {
    const selectElem = document.getElementById('plan') || document.getElementById('membershipPlan');
    if (selectElem) {
        selectElem.value = planId;
        window.updateSelectedPlanDetails();

        const registerSection = document.getElementById('register') || document.getElementById('membershipForm');
        if (registerSection) {
            registerSection.scrollIntoView({ behavior: 'smooth' });
        }
    }
};

window.updateSelectedPlanDetails = function() {
    const selectElem = document.getElementById('plan') || document.getElementById('membershipPlan');
    const summaryPlanName = document.getElementById('summaryPlanName');
    const summaryPlanPrice = document.getElementById('summaryPlanPrice');
    const summaryTotalToday = document.getElementById('summaryTotalToday');

    if (!selectElem) return;

    const selectedValue = selectElem.value;

    if (selectedValue && planPrices[selectedValue]) {
        const plan = planPrices[selectedValue];
        if (summaryPlanName) summaryPlanName.textContent = plan.name;
        if (summaryPlanPrice) summaryPlanPrice.textContent = `$${plan.price.toFixed(2)} / mes`;
        if (summaryTotalToday) summaryTotalToday.textContent = `$${plan.price.toFixed(2)}`;
    } else {
        if (summaryPlanName) summaryPlanName.textContent = 'Ninguna seleccionada';
        if (summaryPlanPrice) summaryPlanPrice.textContent = '$0.00 / mes';
        if (summaryTotalToday) summaryTotalToday.textContent = '$0.00';
    }
};

function mostrarEnlaceReciboEnModal(successModal, reciboUrl) {
    if (!successModal || !reciboUrl) return;

    let enlaceRecibo = document.getElementById('downloadReceiptLink');
    if (!enlaceRecibo) {
        enlaceRecibo = document.createElement('a');
        enlaceRecibo.id = 'downloadReceiptLink';
        enlaceRecibo.target = '_blank';
        enlaceRecibo.rel = 'noopener noreferrer';
        enlaceRecibo.textContent = 'Descargar recibo PDF (Azure)';
        enlaceRecibo.style.display = 'inline-block';
        enlaceRecibo.style.marginTop = '12px';
        enlaceRecibo.style.marginBottom = '10px';
        enlaceRecibo.style.padding = '10px 16px';
        enlaceRecibo.style.borderRadius = '8px';
        enlaceRecibo.style.backgroundColor = '#1e293b';
        enlaceRecibo.style.color = '#ffffff';
        enlaceRecibo.style.textDecoration = 'none';
        enlaceRecibo.style.fontWeight = '600';

        const modalContenido = successModal.querySelector('.modal-content') || successModal;
        const botonExperiencia = modalContenido.querySelector('button') || document.getElementById('startExperienceBtn');
        if (botonExperiencia && botonExperiencia.parentNode) {
            botonExperiencia.parentNode.insertBefore(enlaceRecibo, botonExperiencia);
        } else {
            modalContenido.appendChild(enlaceRecibo);
        }
    }

    enlaceRecibo.href = reciboUrl;
}

async function enviarRegistroConFallback(payload) {
    const baseUrl = (window.PLATINUM_API_BASE_URL || '').replace(/\/+$/, '');
    const endpoints = [`${baseUrl}/api/register`, `${baseUrl}/register`];

    let ultimaRespuesta = null;
    let ultimoTexto = '';

    for (const url of endpoints) {
        const respuesta = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const texto = await respuesta.text();
        ultimaRespuesta = respuesta;
        ultimoTexto = texto;

        // Si no es 404 ni 405, encontramos una ruta activa del backend
        if (respuesta.status !== 404 && respuesta.status !== 405) {
            break;
        }
    }

    let data = {};
    if (ultimoTexto) {
        try {
            data = JSON.parse(ultimoTexto);
        } catch (_) {
            data = { message: ultimoTexto };
        }
    }

    return { respuesta: ultimaRespuesta, data };
}

window.handlePaymentSubmit = async function(event) {
    if (event) event.preventDefault();

    const membershipForm = document.getElementById('membershipForm');
    const selectElem = document.getElementById('plan') || document.getElementById('membershipPlan');
    const selectedPlanId = selectElem ? selectElem.value : null;

    if (!selectedPlanId || !planPrices[selectedPlanId]) {
        alert('Por favor, selecciona una membresía antes de continuar.');
        return;
    }

    const submitBtn = document.getElementById('submitBtn') || document.querySelector('.btn-submit');
    const btnText = submitBtn ? submitBtn.querySelector('.btn-text') : null;

    if (submitBtn) submitBtn.disabled = true;
    if (btnText) btnText.textContent = 'Procesando...';

    const formData = membershipForm ? new FormData(membershipForm) : new FormData();
    const datos = Object.fromEntries(formData);

    const nombreUsuario = datos.nombre || datos.cardNameInput || 'Miembro';
    const correoLimpiado = (datos.correo || datos.email || '').trim().toLowerCase();
    const telefonoUsuario = datos.telefono || datos.phone || null;
    const correoOTelefono = correoLimpiado || telefonoUsuario || (nombreUsuario.toLowerCase().replace(/\s+/g, '') + '@gmail.com');
    const passwordUsuario = datos.password || datos.clave || '123456';

    const edadNumero = datos.edad && !isNaN(datos.edad) ? parseInt(datos.edad, 10) : null;
    const pesoNumero = datos.peso && !isNaN(datos.peso) ? parseFloat(datos.peso) : null;
    const alturaNumero = datos.altura && !isNaN(datos.altura) ? parseFloat(datos.altura) : null;

    let reciboUrl = null;

    try {
        const { respuesta, data: dataBackend } = await enviarRegistroConFallback({
            nombre: nombreUsuario,
            correo: correoOTelefono,
            telefono: telefonoUsuario,
            edad: edadNumero,
            peso: pesoNumero,
            altura: alturaNumero,
            plan: selectedPlanId,
            password: passwordUsuario
        });

        if (!respuesta || !respuesta.ok) {
            const statusCode = respuesta ? respuesta.status : 'sin respuesta';
            const detalleError = (dataBackend && typeof dataBackend.message === 'string' && !dataBackend.message.trim().startsWith('<!DOCTYPE'))
                ? dataBackend.message
                : `El servidor respondió con estado ${statusCode} en /register.`;

            alert(detalleError);
            if (submitBtn) submitBtn.disabled = false;
            if (btnText) btnText.textContent = 'Completar Registro';
            return;
        }

        reciboUrl = dataBackend.reciboUrl || null;
    } catch (err) {
        console.error('Error enviando registro al backend:', err);
        alert('Error de conexión con el servidor al registrar.');
        if (submitBtn) submitBtn.disabled = false;
        if (btnText) btnText.textContent = 'Completar Registro';
        return;
    }

    const planInfo = planPrices[selectedPlanId];
    const nombrePlan = planInfo ? planInfo.name : 'Platinum';
    const precioPlan = planInfo ? `$${planInfo.price.toFixed(2)}` : '$0.00';
    const transaccionAleatoria = 'TXN-PLAT-' + Math.floor(100000 + Math.random() * 900000);

    window.registrarNuevoUsuario(nombreUsuario, correoOTelefono, passwordUsuario, nombrePlan);

    const userSessionData = {
        nombre: nombreUsuario,
        membresía: nombrePlan,
        precio: precioPlan,
        transaccion: transaccionAleatoria,
        fecha: new Date().toLocaleDateString(),
        reciboUrl: reciboUrl
    };
    localStorage.setItem('platinumUserSession', JSON.stringify(userSessionData));
    localStorage.setItem('isLoggedIn', 'true');

    const successModal = document.getElementById('successModal') || document.querySelector('.modal-overlay');
    if (successModal) {
        successModal.classList.add('active');
        mostrarEnlaceReciboEnModal(successModal, reciboUrl);
    }

    const filasDetalle = document.querySelectorAll('#successModal p, #successModal div, #successModal span, #successModal strong');
    filasDetalle.forEach(el => {
        let textoLinea = el.textContent;

        if (textoLinea.includes('Miembro:') && textoLinea.includes('---')) {
            el.innerHTML = el.innerHTML.replace('---', nombreUsuario);
        }
        if (textoLinea.includes('Membresía:') && textoLinea.includes('---')) {
            el.innerHTML = el.innerHTML.replace('---', nombrePlan);
        }
        if (textoLinea.includes('TXN-PLAT-000000')) {
            el.innerHTML = el.innerHTML.replace('TXN-PLAT-000000', transaccionAleatoria);
        }
    });

    const modalHtml = document.getElementById('successModal');
    if (modalHtml && modalHtml.innerHTML.includes('$0.00')) {
        modalHtml.innerHTML = modalHtml.innerHTML.replace(/\$0\.00/g, precioPlan);
    }

    const botonExperiencia = successModal ? successModal.querySelector('button') : document.getElementById('startExperienceBtn');

    if (botonExperiencia) {
        const nuevoBoton = botonExperiencia.cloneNode(true);
        botonExperiencia.parentNode.replaceChild(nuevoBoton, botonExperiencia);

        nuevoBoton.addEventListener('click', (e) => {
            e.preventDefault();

            const urlDashboard = `https://premium-gym-dashboard-v2-d1cs.vercel.app/?nombre=${encodeURIComponent(nombreUsuario)}&plan=${encodeURIComponent(nombrePlan)}&precio=${encodeURIComponent(precioPlan)}&txn=${encodeURIComponent(transaccionAleatoria)}`;

            window.location.href = urlDashboard;
        });
    }

    if (submitBtn) submitBtn.disabled = false;
    if (btnText) btnText.textContent = 'Completar Registro';
};

window.closeSuccessModal = function() {
    const successModal = document.getElementById('successModal') || document.querySelector('.modal-overlay');
    const form = document.getElementById('membershipForm');
    const creditCard = document.getElementById('creditCard');

    if (successModal) successModal.classList.remove('active');
    if (creditCard) creditCard.classList.remove('flipped');

    if (form) {
        form.reset();
    }
};