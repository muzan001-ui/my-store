const express = require('express');
const https = require('https');
const path = require('path');

const app = express();
const PORT = 3000;

const TELEGRAM_BOT_TOKEN = '8994427836:AAGyvnV4hc5Bk6KeMxNvVW0ebgb-sDzZHSE';
const TELEGRAM_CHAT_ID = '5137029695';

let products = [];

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// خدمة الملفات من مجلد public
app.use(express.static(path.join(__dirname, 'public')));

// المسارات الرئيسية
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// ==========================================
// 📦 مسارات المنتجات (API)
// ==========================================
app.get('/api/products', (req, res) => {
    res.json(products);
});

app.post('/api/products', (req, res) => {
    const newProduct = {
        id: Date.now(),
        title: req.body.title || req.body.name,
        price: req.body.price,
        image: req.body.image || req.body.imageUrl || '',
        description: req.body.description || ''
    };
    products.push(newProduct);
    console.log('➕ تم إضافة منتج جديد:', newProduct);
    res.status(201).json({ success: true, product: newProduct });
});

// ==========================================
// ✉️ مسار الطلبيات والتليجرام (API)
// ==========================================
function sendTelegramNotification(order) {
    if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) return;

    const message = 
`🛍️ *طلبية جديدة في المتجر!*

👤 *الاسم:* ${order.name || order.fullName || 'غير محدد'}
📞 *الهاتف:* ${order.phone || 'غير محدد'}
📍 *العنوان:* ${order.address || order.city || 'غير محدد'}
🚚 *التوصيل:* ${order.delivery || order.delivery_type || 'غير محدد'}
📦 *المنتج:* ${order.product || order.product_title || 'منتج من المتجر'}
💰 *المبلغ الإجمالي:* ${order.totalPrice || order.total_price || 'غير محدد'} د.ج`;

    const data = JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: message,
        parse_mode: 'Markdown'
    });

    const options = {
        hostname: 'api.telegram.org',
        path: `/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(data)
        }
    };

    const req = https.request(options, (res) => {
        res.on('data', () => {});
    });

    req.on('error', (error) => {
        console.error('❌ خطأ تليجرام:', error.message);
    });

    req.write(data);
    req.end();
}

app.post('/api/orders', (req, res) => {
    const orderData = req.body;
    console.log('📦 تم استقبال طلب جديد:', orderData);
    sendTelegramNotification(orderData);
    res.json({ success: true, message: 'تم استلام طلبك بنجاح!' });
});

app.listen(PORT, () => {
    console.log(`🚀 السيرفر شغال على: http://localhost:${PORT}`);
});
