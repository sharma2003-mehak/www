// ========== DATA STORAGE ==========
let ordersDatabase = JSON.parse(localStorage.getItem('foodiesOrders')) || [];
let notificationCount = parseInt(localStorage.getItem('notifCount')) || 0;
let notificationsList = JSON.parse(localStorage.getItem('notifications')) || [];

// ========== HELPER FUNCTIONS ==========
function saveOrders() { 
  localStorage.setItem('foodiesOrders', JSON.stringify(ordersDatabase)); 
}

function updateNotificationBadge() { 
  const badge = document.getElementById('notifBadge');
  if (badge) badge.innerText = notificationCount;
  localStorage.setItem('notifCount', notificationCount); 
}

function showToast(message, isError = false) { 
  const existing = document.querySelector('.toast-msg'); 
  if(existing) existing.remove(); 
  const toast = document.createElement('div'); 
  toast.className = 'toast-msg'; 
  toast.style.backgroundColor = isError ? '#9e2d2f' : '#2a6230'; 
  toast.innerText = message; 
  document.body.appendChild(toast); 
  setTimeout(() => toast.remove(), 2800); 
}

function addNotification(message, customerPhone = '', customerName = '') {
  notificationCount++;
  updateNotificationBadge();
  const notificationObj = { 
    id: Date.now(), 
    message: message, 
    customerPhone: customerPhone, 
    customerName: customerName, 
    time: new Date().toLocaleString(), 
    read: false 
  };
  notificationsList.unshift(notificationObj);
  notificationsList = notificationsList.slice(0, 30);
  localStorage.setItem('notifications', JSON.stringify(notificationsList));
  showToast(message, false);
  
  if (Notification.permission === 'granted') {
    new Notification('Foodies Hub', { 
      body: message, 
      icon: 'https://cdn-icons-png.flaticon.com/512/1046/1046784.png' 
    });
  }
}

function generateOrderId() { 
  return 'ORD' + Date.now() + Math.floor(Math.random() * 1000); 
}

if (Notification.permission === 'default') { 
  Notification.requestPermission(); 
}

// ========== WHATSAPP NOTIFICATION (BEST - DIRECT MESSAGE) ==========
function sendWhatsAppNotification(order, status) {
  let cleanPhone = order.phone.toString().replace(/\D/g, '');
  if (cleanPhone.startsWith('0')) cleanPhone = cleanPhone.substring(1);
  if (!cleanPhone.startsWith('91')) cleanPhone = '91' + cleanPhone;
  
  let statusEmoji = "", statusText = "", eta = order.deliveryTime || "25 mins";
  
  switch(status) {
    case 'Confirmed': case 'Order Confirmed':
      statusEmoji = "✅"; statusText = "Your order has been confirmed!"; break;
    case 'Preparing':
      statusEmoji = "👨‍🍳"; statusText = "Your order is being prepared fresh!"; eta = "20 mins"; break;
    case 'Packed':
      statusEmoji = "📦"; statusText = "Your order has been packed!"; eta = "15 mins"; break;
    case 'On The Way':
      statusEmoji = "🛵"; statusText = "Your rider is on the way!"; eta = "10 mins"; break;
    case 'Delivered':
      statusEmoji = "🎉"; statusText = "Order delivered! Enjoy your meal!"; eta = "Delivered"; break;
    default: statusEmoji = "🍜"; statusText = "Your order status has been updated.";
  }
  
  const message = `🍜 *FOODIES HUB* 🍜%0A%0A${statusEmoji} *ORDER ${status.toUpperCase()}*%0A%0A👋 Hello *${order.customerName}*,%0A%0A${statusText}%0A%0A📋 *Order Details:*%0A🆔 ID: ${order.orderId}%0A🍽️ Item: ${order.itemName}%0A💰 Amount: ₹${order.price}%0A🛵 Rider: ${order.rider || 'Rahul'}%0A⏱️ ETA: ${eta}%0A📍 Address: ${order.address.substring(0, 40)}%0A%0A🔔 *Track live on our website!*%0A%0AThank you for choosing Foodies Hub! ❤️`;
  
  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${message}`;
  
  if(confirm(`📱 Send WhatsApp notification to ${order.customerName} (${cleanPhone})?\n\nClick OK to open WhatsApp and send message`)) {
    window.open(whatsappUrl, '_blank');
    showToast(`📱 WhatsApp opened for ${order.customerName}`, false);
    return true;
  }
  return false;
}

// ========== EMAIL NOTIFICATION (Opens Email Client) ==========
function sendEmailNotification(order, status) {
  let customerEmail = order.email;
  
  if(!customerEmail || customerEmail === "") {
    customerEmail = prompt(`📧 Send email to ${order.customerName}\n\nEnter customer email address:`, `${order.phone}@example.com`);
    if(!customerEmail || customerEmail === "") {
      showToast('❌ Email not sent - No email address provided', true);
      return false;
    }
    order.email = customerEmail;
    saveOrders();
  }
  
  let statusEmoji = "", statusMessage = "", eta = order.deliveryTime || "25 mins";
  
  switch(status) {
    case 'Confirmed': case 'Order Confirmed':
      statusEmoji = "✅"; statusMessage = "Your order has been confirmed!"; break;
    case 'Preparing':
      statusEmoji = "👨‍🍳"; statusMessage = "Your order is being prepared fresh!"; eta = "20 mins"; break;
    case 'Packed':
      statusEmoji = "📦"; statusMessage = "Your order has been packed!"; eta = "15 mins"; break;
    case 'On The Way':
      statusEmoji = "🛵"; statusMessage = "Your rider is on the way!"; eta = "10 mins"; break;
    case 'Delivered':
      statusEmoji = "🎉"; statusMessage = "Order delivered! Enjoy your meal!"; eta = "Delivered"; break;
    default: statusEmoji = "🍜"; statusMessage = "Your order status has been updated.";
  }
  
  const subject = `🍜 Foodies Hub - Order ${status} - #${order.orderId}`;
  const body = `${statusEmoji} ORDER ${status.toUpperCase()} ${statusEmoji}

Hello ${order.customerName},

${statusMessage}

━━━━━━━━━━━━━━━━━━━━━
📋 ORDER DETAILS
━━━━━━━━━━━━━━━━━━━━━

🆔 Order ID: ${order.orderId}
🍽️ Item: ${order.itemName}
💰 Amount: ₹${order.price}
💳 Payment: ${order.paymentMethod === 'cash' ? 'Cash on Delivery' : 'QR Payment'}

━━━━━━━━━━━━━━━━━━━━━
🚚 DELIVERY INFO
━━━━━━━━━━━━━━━━━━━━━

🛵 Rider: ${order.rider || 'Rahul'}
⏱️ ETA: ${eta}
📍 Address: ${order.address}

━━━━━━━━━━━━━━━━━━━━━

🔔 Track your order live on our website!

Thank you for choosing Foodies Hub! ❤️

━━━━━━━━━━━━━━━━━━━━━
Foodies Hub - Authentic Asian Flavors
© ${new Date().getFullYear()} Foodies Hub`;
  
  const mailtoLink = `mailto:${customerEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  window.open(mailtoLink, '_blank');
  showToast(`📧 Email client opened for ${customerEmail} - Click Send to deliver`, false);
  return true;
}

// ========== DIGITAL RECEIPT ==========
function showDigitalReceipt(order) {
  const modalDiv = document.createElement('div');
  modalDiv.className = 'receipt-modal';
  modalDiv.innerHTML = `
    <div class="receipt-content">
      <div class="receipt-header"><h2>🍜 FOODIES HUB</h2><p>Digital Receipt</p><small>Order #: ${order.orderId}</small><br><small>Date: ${order.timestamp}</small></div>
      <div class="receipt-details">
        <div class="receipt-row"><span>Item:</span><span><strong>${order.itemName}</strong></span></div>
        <div class="receipt-row"><span>Customer:</span><span>${order.customerName}</span></div>
        <div class="receipt-row"><span>Phone:</span><span>${order.phone}</span></div>
        <div class="receipt-row"><span>Email:</span><span>${order.email || 'Not provided'}</span></div>
        <div class="receipt-row"><span>Address:</span><span>${order.address.substring(0, 50)}</span></div>
        <div class="receipt-row receipt-total"><span>TOTAL:</span><span>₹${order.price}</span></div>
        <div class="receipt-row"><span>Status:</span><span style="color:#2b7a3e;">✅ ${order.status}</span></div>
        <div class="receipt-row"><span>Rider:</span><span>🛵 ${order.rider || 'Rahul'}</span></div>
        <div class="receipt-row"><span>ETA:</span><span>⏱️ ${order.deliveryTime || '25 mins'}</span></div>
      </div>
      <button class="print-receipt" onclick="window.print()" style="background:#2c6e2f; color:white; width:100%; padding:10px; margin-top:15px; border-radius:40px; border:none; cursor:pointer;">🖨️ Print Receipt</button>
      <button class="close-receipt" onclick="this.closest('.receipt-modal').remove()" style="background:#95a5a6; width:100%; margin-top:8px; padding:10px; border-radius:40px; border:none; cursor:pointer;">Close</button>
    </div>
  `;
  document.body.appendChild(modalDiv);
}

// ========== THANK YOU MODAL ==========
function showThankYouModal(orderDetails) {
  const modal = document.createElement('div');
  modal.className = 'thankyou-modal';
  modal.innerHTML = `
    <div class="thankyou-content">
      <div class="thankyou-icon">🍜❤️</div>
      <h1>Thank You for Visiting Foodies Hub!</h1>
      <p style="color: #e67e22; font-weight: 500;">Your order has been placed successfully!</p>
      <div class="order-details-box">
        <h3 style="text-align: center; color: #d35400;">📋 Your Order Details</h3>
        <div class="order-detail-row"><span>Order ID:</span><span>${orderDetails.orderId}</span></div>
        <div class="order-detail-row"><span>Item:</span><span>${orderDetails.itemName}</span></div>
        <div class="order-detail-row"><span>Amount:</span><span>₹${orderDetails.price}</span></div>
        <div class="order-detail-row"><span>Name:</span><span>${orderDetails.customerName}</span></div>
        <div class="order-detail-row"><span>Phone:</span><span>${orderDetails.phone}</span></div>
        <div class="order-detail-row"><span>Email:</span><span>${orderDetails.email || 'Not provided'}</span></div>
        <div class="order-detail-row"><span>Address:</span><span>${orderDetails.address}</span></div>
        <div class="order-detail-row"><span>Rider:</span><span>🛵 ${orderDetails.rider}</span></div>
        <div class="order-detail-row"><span>ETA:</span><span>⏱️ ${orderDetails.deliveryTime}</span></div>
      </div>
      <p style="font-size: 0.9rem;">✨ WhatsApp notification sent! Check your phone 📱</p>
      <button class="thankyou-btn" onclick="this.closest('.thankyou-modal').remove(); viewReceiptById('${orderDetails.orderId}')">📄 View Receipt</button>
      <button class="thankyou-btn" style="background: #95a5a6;" onclick="this.closest('.thankyou-modal').remove()">🔙 Continue Shopping</button>
    </div>
  `;
  document.body.appendChild(modal);
}

window.viewReceiptById = function(orderId) { 
  const order = ordersDatabase.find(o => o.orderId === orderId); 
  if(order) showDigitalReceipt(order); 
};

// ========== ADD ORDER TO HISTORY ==========
function addOrderToHistory(orderDetails) {
  const newOrder = {
    orderId: generateOrderId(),
    customerName: orderDetails.name,
    phone: orderDetails.phone,
    email: orderDetails.email || '',
    address: orderDetails.address,
    itemName: orderDetails.itemName,
    price: orderDetails.price,
    paymentMethod: orderDetails.paymentMethod,
    status: 'Order Confirmed',
    rider: 'Rahul',
    deliveryTime: '25 mins',
    timestamp: new Date().toLocaleString()
  };
  ordersDatabase.unshift(newOrder);
  saveOrders();
  
  addNotification(`🆕 NEW ORDER! ${orderDetails.name} ordered ${orderDetails.itemName} for ₹${orderDetails.price}`, orderDetails.phone, orderDetails.name);
  
  // Send WhatsApp notification (Primary - Best)
  setTimeout(() => { sendWhatsAppNotification(newOrder, 'Confirmed'); }, 500);
  
  // Optional Email (if email provided)
  if(newOrder.email && newOrder.email !== "") {
    setTimeout(() => { sendEmailNotification(newOrder, 'Confirmed'); }, 1000);
  }
  
  showThankYouModal(newOrder);
  renderAllHistories();
  
  // FIX: Order ke baad sirf MENU tab dikhao, History nahi
  setTimeout(() => {
    const menuTabBtn = document.querySelector('#homePage .tab-btn[data-tab="menu-tab-landing"]');
    if(menuTabBtn) menuTabBtn.click();
  }, 200);
  
  return newOrder;
}

// ========== PROGRESS FUNCTIONS ==========
function getProgressWidth(status) {
  if(status === 'Order Confirmed') return 10;
  if(status === 'Preparing') return 30;
  if(status === 'Packed') return 50;
  if(status === 'On The Way') return 75;
  if(status === 'Delivered') return 100;
  return 10;
}

function getStatusColor(status) {
  if(status.includes('Confirmed')) return '#f39c12';
  if(status.includes('Preparing')) return '#3498db';
  if(status.includes('Packed')) return '#9b59b6';
  if(status.includes('On The Way')) return '#e67e22';
  if(status.includes('Delivered')) return '#27ae60';
  return '#2a6230';
}

// ========== RENDER HISTORY ==========
function renderHistoryToContainer(containerId) {
  const container = document.getElementById(containerId);
  if(!container) return;
  
  let filtered = [...ordersDatabase];
  let phoneFilter = '', addressFilter = '';
  
  if(containerId === 'historyListLanding') {
    const phoneInput = document.getElementById('searchPhoneLanding');
    const addressInput = document.getElementById('searchAddressLanding');
    phoneFilter = phoneInput ? phoneInput.value.trim() : '';
    addressFilter = addressInput ? addressInput.value.trim() : '';
  }
  
  if(phoneFilter) filtered = filtered.filter(o => o.phone && o.phone.includes(phoneFilter));
  if(addressFilter) filtered = filtered.filter(o => o.address && o.address.toLowerCase().includes(addressFilter.toLowerCase()));
  
  if(filtered.length === 0) { 
    container.innerHTML = '<div style="text-align: center; padding: 40px;">📭 No orders found.</div>'; 
    return; 
  }
  
  container.innerHTML = filtered.map(order => `
    <div class="history-card">
      <div style="display: flex; justify-content: space-between;">
        <span style="color:#e67e22;">🆔 ${order.orderId}</span>
        <span>📅 ${order.timestamp}</span>
      </div>
      <div style="font-size:1.2rem; font-weight:700;">🍜 ${order.itemName} - ₹${order.price}</div>
      <div>👤 ${order.customerName} | 📞 ${order.phone} | 📧 ${order.email || 'No email'}</div>
      <div>📍 ${order.address}</div>
      <div class="tracking-box" style="margin-top:10px; padding:10px; background:#f8f9fa; border-radius:12px;">
        <div style="display:flex; justify-content:space-between; font-size:11px;">
          <span>👨‍🍳 Preparing</span><span>📦 Packed</span><span>🛵 On Way</span><span>✅ Delivered</span>
        </div>
        <div style="height:5px; background:#e0e0e0; border-radius:3px; margin:8px 0;">
          <div style="width:${getProgressWidth(order.status)}%; height:5px; background:#e67e22; border-radius:3px;"></div>
        </div>
        <div><strong>📍 Status:</strong> ${order.status}</div>
        <div>🛵 Rider: ${order.rider} | ⏱️ ETA: ${order.deliveryTime}</div>
      </div>
      <button onclick='viewReceiptById("${order.orderId}")' style="margin-top:8px; background:#f0e0d0; border:none; padding:5px 12px; border-radius:20px;">📄 Receipt</button>
    </div>
  `).join('');
}

function renderAllHistories() { renderHistoryToContainer('historyListLanding'); }

// ========== PDF EXPORT ==========
async function exportFilteredToPDFLanding() {
  let filtered = [...ordersDatabase];
  const phoneFilter = document.getElementById('searchPhoneLanding')?.value.trim() || '';
  const addressFilter = document.getElementById('searchAddressLanding')?.value.trim() || '';
  if(phoneFilter) filtered = filtered.filter(o => o.phone && o.phone.includes(phoneFilter));
  if(addressFilter) filtered = filtered.filter(o => o.address && o.address.toLowerCase().includes(addressFilter.toLowerCase()));
  if(filtered.length === 0) { showToast('❌ No orders to export!', true); return; }
  
  showToast('📄 Generating PDF...', false);
  const pdfContainer = document.createElement('div');
  pdfContainer.style.position = 'absolute'; pdfContainer.style.top = '-9999px';
  pdfContainer.style.width = '800px'; pdfContainer.style.background = 'white'; pdfContainer.style.padding = '30px';
  
  let ordersHTML = '', total = 0;
  filtered.forEach(o => { total += o.price; ordersHTML += `<div style="border:1px solid #ffcf9a; padding:15px; margin-bottom:10px;"><div><strong>${o.orderId}</strong> | ${o.timestamp}</div><div>${o.itemName} - ₹${o.price}</div><div>${o.customerName} | ${o.phone} | ${o.email || 'N/A'}</div><div>${o.address}</div><div>Status: ${o.status} | Rider: ${o.rider} | ETA: ${o.deliveryTime}</div></div>`; });
  pdfContainer.innerHTML = `<div style="text-align:center"><h2>🍜 FOODIES HUB REPORT</h2><p>Total Orders: ${filtered.length} | Amount: ₹${total}</p></div>${ordersHTML}`;
  document.body.appendChild(pdfContainer);
  try {
    const { jsPDF } = window.jspdf;
    const canvas = await html2canvas(pdfContainer, { scale: 2 });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF();
    pdf.addImage(imgData, 'PNG', 0, 0, 210, (canvas.height * 210) / canvas.width);
    pdf.save(`Foodies_Orders_${Date.now()}.pdf`);
    showToast('✅ PDF Generated!', false);
  } catch(e) { showToast('❌ PDF failed', true); }
  document.body.removeChild(pdfContainer);
}

function clearAllHistory() { 
  if(confirm('Delete ALL history?')) { ordersDatabase = []; saveOrders(); renderAllHistories(); showToast('History cleared', false); } 
}

// ========== RIDER DASHBOARD ==========
function updateOrderStatus(newStatus) {
  if(ordersDatabase.length === 0) { showToast('❌ No orders found!', true); return; }
  
  let eta = '25 mins';
  if(newStatus === 'Preparing') eta = '20 mins';
  if(newStatus === 'Packed') eta = '15 mins';
  if(newStatus === 'On The Way') eta = '10 mins';
  if(newStatus === 'Delivered') eta = 'Delivered';
  
  ordersDatabase[0].status = newStatus;
  ordersDatabase[0].deliveryTime = eta;
  saveOrders();
  renderAllHistories();
  
  addNotification(`📢 Order #${ordersDatabase[0].orderId} status: ${newStatus} | ETA: ${eta}`);
  sendWhatsAppNotification(ordersDatabase[0], newStatus);
  showToast(`✅ Order Updated: ${newStatus} | ETA: ${eta}`, false);
}

// ========== SCANNER IMAGE ==========
function setScannerImageByAmount(amount) {
  const scannerImg = document.getElementById('scanner-image');
  if(!scannerImg) return;
  let imagePath = '';
  if(amount === 120) imagePath = 'images/scanner-120.png';
  else if(amount === 250) imagePath = 'images/scanner-250.png';
  else if(amount === 200) imagePath = 'images/scanner-200.png';
  else if(amount === 210) imagePath = 'images/scanner-210.png';
  else if(amount === 180) imagePath = 'images/scanner-180.png';
  else if(amount === 190) imagePath = 'images/scanner-190.png';
  else if(amount === 160) imagePath = 'images/scanner-160.png';
  else imagePath = `https://quickchart.io/qr?text=UPI://pay?pa=foodies@okhdfcbank&am=${amount}&size=200`;
  scannerImg.src = imagePath;
}

// ========== PAYMENT HANDLERS ==========
let currentOrderDetails = {};

function showPaymentSection(item, price) {
  currentOrderDetails = { itemName: item, price: price };
  document.getElementById('item-name').textContent = item;
  document.getElementById('item-price').textContent = `Total: ₹${price}`;
  document.getElementById('name').value = '';
  document.getElementById('address').value = '';
  document.getElementById('phone').value = '';
  const emailField = document.getElementById('email');
  if(emailField) emailField.value = '';
  
  setScannerImageByAmount(price);
  document.querySelector('input[value="cash"]').checked = true;
  document.getElementById('qr-section')?.classList.add('hidden');
  document.getElementById('order-btn-section')?.classList.remove('hidden');
  
  document.getElementById('homePage')?.classList.add('page-hidden');
  document.getElementById('menuPage')?.classList.add('page-hidden');
  document.getElementById('payment-section').classList.remove('hidden');
  window.scrollTo({ top: 0 });
}

function setupOrderButton() {
  document.getElementById('order-btn')?.addEventListener('click', () => {
    const name = document.getElementById('name').value.trim();
    const address = document.getElementById('address').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const email = document.getElementById('email')?.value.trim() || '';
    
    if(!name || !address || !phone) { showToast('❌ Fill all details', true); return; }
    if(!/^\d{10}$/.test(phone)) { showToast('📞 Phone must be 10 digits', true); return; }
    
    addOrderToHistory({ name, phone, address, email, itemName: currentOrderDetails.itemName, price: currentOrderDetails.price, paymentMethod: 'cash' });
    document.getElementById('payment-section').classList.add('hidden');
    showHomePage();
  });
}

function setupPayButton() {
  document.getElementById('pay-btn')?.addEventListener('click', () => {
    const name = document.getElementById('name').value.trim();
    const address = document.getElementById('address').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const email = document.getElementById('email')?.value.trim() || '';
    
    if(!name || !address || !phone) { showToast('❌ Fill details', true); return; }
    if(!/^\d{10}$/.test(phone)) { showToast('📞 Invalid phone', true); return; }
    if(confirm(`Pay ₹${currentOrderDetails.price} via QR?`)) {
      addOrderToHistory({ name, phone, address, email, itemName: currentOrderDetails.itemName, price: currentOrderDetails.price, paymentMethod: 'qr' });
      document.getElementById('payment-section').classList.add('hidden');
      showHomePage();
    }
  });
}

function showHomePage() { 
  document.getElementById('homePage')?.classList.remove('page-hidden');
  document.getElementById('menuPage')?.classList.add('page-hidden');
  window.scrollTo(0, 0);
  renderAllHistories();
}

function showMenuPage() { 
  document.getElementById('homePage')?.classList.add('page-hidden');
  document.getElementById('menuPage')?.classList.remove('page-hidden');
  window.scrollTo(0, 0);
}

// GLOBAL CLICK HANDLER
document.addEventListener('click', function(e) {
  const orderBtn = e.target.closest('.order-btn');
  if(orderBtn) {
    e.preventDefault();
    const item = orderBtn.getAttribute('data-item');
    const price = parseInt(orderBtn.getAttribute('data-price'));
    if(item && !isNaN(price)) showPaymentSection(item, price);
  }
});

function setupEventListeners() {
  document.getElementById('exploreMenuNewBtn')?.addEventListener('click', (e) => { e.preventDefault(); showMenuPage(); });
  document.getElementById('backToHomeFromMenu')?.addEventListener('click', () => showHomePage());
  document.getElementById('backToMenuBtn')?.addEventListener('click', () => {
    document.getElementById('payment-section').classList.add('hidden');
    showHomePage();
  });
  
  document.getElementById('notificationBell')?.addEventListener('click', () => {
    if(notificationsList.length === 0) alert('🔔 No notifications');
    else {
      let txt = '🔔 NOTIFICATIONS:\n\n';
      notificationsList.slice(0,10).forEach((n,i)=> { txt += `${i+1}. ${n.message}\n   📅 ${n.time}\n\n`; });
      alert(txt);
    }
    notificationCount = 0; updateNotificationBadge();
  });
  
  document.querySelectorAll('#homePage .tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.getAttribute('data-tab');
      document.querySelectorAll('#homePage .active-tab').forEach(t => t.style.display = 'none');
      document.getElementById(tabId).style.display = 'block';
      document.querySelectorAll('#homePage .tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      if(tabId === 'history-tab-landing') renderHistoryToContainer('historyListLanding');
    });
  });
  
  document.querySelectorAll('input[name="payment"]').forEach(radio => {
    radio.addEventListener('change', () => {
      if(radio.value === 'qr') {
        document.getElementById('qr-section')?.classList.remove('hidden');
        document.getElementById('order-btn-section')?.classList.add('hidden');
      } else {
        document.getElementById('qr-section')?.classList.add('hidden');
        document.getElementById('order-btn-section')?.classList.remove('hidden');
      }
    });
  });
  
  document.getElementById('searchHistoryBtnLanding')?.addEventListener('click', () => renderHistoryToContainer('historyListLanding'));
  document.getElementById('pdfExportBtnLanding')?.addEventListener('click', exportFilteredToPDFLanding);
  document.getElementById('clearHistoryBtnLanding')?.addEventListener('click', clearAllHistory);
  document.getElementById('phone')?.addEventListener('input', function(e) { this.value = this.value.replace(/[^0-9]/g, '').slice(0,10); });
  document.getElementById('refresh-scanner')?.addEventListener('click', () => { if(currentOrderDetails.price) setScannerImageByAmount(currentOrderDetails.price); });
}

function init() {
  setupOrderButton();
  setupPayButton();
  setupEventListeners();
  showHomePage();
  document.getElementById('menu-tab-landing').style.display = 'block';
  document.getElementById('history-tab-landing').style.display = 'none';
  updateNotificationBadge();
  renderAllHistories();
  setTimeout(() => addNotification('🎉 Welcome to Foodies Hub!'), 1000);
}

document.addEventListener('DOMContentLoaded', init);