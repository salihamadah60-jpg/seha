import express from 'express';
import mongoose from 'mongoose';
import logger from 'morgan';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import winston from 'winston';
import dotenv from 'dotenv';
import bodyParser from 'body-parser';
import session from 'express-session';
import multer from 'multer';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import indexRouter from './routes/index.js';
import authRouter from './routes/authRoutes.js';
import apiRouter from './routes/apiRoutes.js';
import userRouter from './routes/userRoutes.js';
import puppeteer from 'puppeteer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config();

const app = express();

app.set('trust proxy', 1);

const loggerInstance = winston.createLogger({
    level: 'info',
    format: winston.format.json(),
    transports: [
        new winston.transports.Console(),
        new winston.transports.File({ filename: 'error.log', level: 'error' })
    ],
});

app.use(cors({
    origin: ['https://seha.work', 'https://seha.live', 'http://localhost:5177', 'http://51.20.127.223:5177'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.options('*', cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(session({
    secret: process.env.SESSION_SECRET || 'your-secret-key',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: process.env.NODE_ENV === 'production' }
}));

app.use(logger('dev'));
app.use(helmet());

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    // Skip lightweight image/suggestions endpoints to avoid blocking admin submission
    skip: (req) => {
        const url = req.originalUrl || req.url || '';
        return url.startsWith('/api/hospitals') || url.startsWith('/api/images');
    }
});
app.use(limiter);

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/');
    },
    filename: function (req, file, cb) {
        cb(null, `${Date.now()}-${file.originalname}`);
    }
});
const upload = multer({ storage: storage });

mongoose.connect(process.env.MONGODB_URI)
    .then(() => loggerInstance.info('Connected to MongoDB'))
    .catch((err) => loggerInstance.error('Error connecting to MongoDB:', err));

app.use('/', indexRouter);
app.use('/auth', authRouter);
app.use('/api', apiRouter);
app.use('/users', userRouter);

app.post('/status-callback', (req, res) => {
    const messageSid = req.body.MessageSid;
    const status = req.body.MessageStatus;
    loggerInstance.info(`Message SID: ${messageSid}, Status: ${status}`);
    res.status(200).send('OK');
});

app.use(express.static(path.join(__dirname, 'client/public')));
app.get('/convert', async (req, res) => {
    const url = req.query.url;
    if (!url) {
        const errorMessage = 'يرجى تقديم URL صحيح.';
        loggerInstance.error(errorMessage, { route: '/convert', url });
        return res.status(400).send(errorMessage);
    }

    try {
        const launchOptions = {
            executablePath: 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
        };
        const browser = await puppeteer.launch(launchOptions);
        const page = await browser.newPage();
        await page.goto(url, { waitUntil: 'networkidle0' });
        const pdfBuffer = await page.pdf({ format: 'A4' });
        await browser.close();

        res.type('application/pdf');
        res.send(pdfBuffer);
    } catch (error) {
        loggerInstance.error('Error generating PDF', { error: error.message, stack: error.stack });
        res.status(500).send('حدث خطأ أثناء تحويل الصفحة إلى PDF.');
    }
});

// مسار لكتابة وتعديل محتوى ملف table.html
app.post('/write-html', (req, res) => {
    const { content } = req.body;
    const filePath = path.join(__dirname, 'seha', 'views', 'table.html');

    fs.writeFile(filePath, content, (err) => {
        if (err) {
            loggerInstance.error('Error writing to file', { error: err.message, stack: err.stack });
            return res.status(500).send('حدث خطأ أثناء كتابة الملف.');
        }
        console.log('File has been saved!');
        res.status(200).send('تم حفظ الملف بنجاح!');
    });
});

// مسار لحذف ملف table.html
app.delete('/delete-html', (req, res) => {
    const filePath = path.join(__dirname, 'seha', 'views', 'table.html');

    fs.unlink(filePath, (err) => {
        if (err) {
            loggerInstance.error('Error deleting file', { error: err.message, stack: err.stack });
            return res.status(500).send('حدث خطأ أثناء حذف الملف.');
        }
        console.log('File has been deleted!');
        res.status(200).send('تم حذف الملف بنجاح!');
    });
});

// خطأ معالجة middleware
app.use((err, req, res, next) => {
    loggerInstance.error(err.stack);
    res.status(500).json({ error: 'حدث خطأ في الخادم', message: err.message });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
    loggerInstance.info(`Server is running on port ${PORT}`);
    console.log(`Server is running on port ${PORT}`);
});