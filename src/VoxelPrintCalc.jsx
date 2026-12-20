import React, { useState, useRef } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Printer, Download, FileText, User, Box } from 'lucide-react';
import './VoxelPrintCalc.css';

// Курсы: сколько единиц валюты в 1 USD.
// ВАЖНО: значения приблизительные, обнови их на актуальные.
const RATES_PER_USD = {
    USD: 1,
    RUB: 90,
    AMD: 390,
    EUR: 0.92
};

const CURRENCY_SYMBOLS = {
    RUB: '₽', AMD: '֏', USD: '$', EUR: '€'
};

// Конвертация значения из одной валюты в другую
const convertValue = (value, from, to) => {
    if (value === '' || value === null || value === undefined) return '';
    const n = Number(value);
    if (!Number.isFinite(n)) return value;
    const result = (n / RATES_PER_USD[from]) * RATES_PER_USD[to];
    return String(Number(result.toFixed(4)));
};

// Ограничение значения минимумом/максимумом
const clamp = (value, min, max) => {
    if (value === '') return '';
    const n = Number(value);
    if (!Number.isFinite(n)) return '';
    return String(Math.min(Math.max(n, min), max));
};

export default function VoxelPrintCalc() {
    const receiptRef = useRef(null);

    const [storeName, setStoreName] = useState('');
    const [modelName, setModelName] = useState('');
    const [baseCurrency, setBaseCurrency] = useState('RUB');

    const [plasticType, setPlasticType] = useState('PETG');
    const [plasticWeight, setPlasticWeight] = useState('');
    const [plasticPrice, setPlasticPrice] = useState('');

    const [printHours, setPrintHours] = useState('');
    const [printMinutes, setPrintMinutes] = useState('');
    const [powerWatts, setPowerWatts] = useState('');
    const [electricityRate, setElectricityRate] = useState('');

    const [machineRate, setMachineRate] = useState('');
    const [laborCost, setLaborCost] = useState('');
    const [defectRate, setDefectRate] = useState('');
    const [margin, setMargin] = useState('');

    const [isDownloading, setIsDownloading] = useState(false);

    // Смена валюты: пересчитываем все денежные поля по курсу
    const handleCurrencyChange = (newCurrency) => {
        const oldCurrency = baseCurrency;
        if (newCurrency === oldCurrency) return;

        setPlasticPrice(prev => convertValue(prev, oldCurrency, newCurrency));
        setElectricityRate(prev => convertValue(prev, oldCurrency, newCurrency));
        setMachineRate(prev => convertValue(prev, oldCurrency, newCurrency));
        setLaborCost(prev => convertValue(prev, oldCurrency, newCurrency));
        setBaseCurrency(newCurrency);
    };

    // Числа (отрицательные значения отбрасываются)
    const toNum = (v) => Math.max(Number(v) || 0, 0);

    const weight = toNum(plasticWeight);
    const priceKg = toNum(plasticPrice);
    const hours = toNum(printHours);
    const mins = Math.min(toNum(printMinutes), 59);
    const watts = toNum(powerWatts);
    const eRate = toNum(electricityRate);
    const mRate = toNum(machineRate);
    const labor = toNum(laborCost);
    const defect = toNum(defectRate);
    const marg = toNum(margin);

    const timeInHours = hours + mins / 60;

    // Расчёты
    const costMaterial = (weight / 1000) * priceKg;
    const energyKwh = (watts / 1000) * timeInHours;
    const costEnergy = energyKwh * eRate;
    const costMachine = timeInHours * mRate; // износ принтера за время печати

    const baseCost = costMaterial + costEnergy + costMachine + labor;
    const costDefectValue = baseCost * (defect / 100);
    const costWithDefect = baseCost + costDefectValue;

    const marginValue = costWithDefect * (marg / 100);
    const rawFinal = costWithDefect + marginValue;

    const sym = CURRENCY_SYMBOLS[baseCurrency];
    const isSmallUnitCurrency = baseCurrency === 'USD' || baseCurrency === 'EUR';
    const rowDecimals = isSmallUnitCurrency ? 2 : 1;

    const fmt = (v) => v.toFixed(rowDecimals);
    const finalPriceText = isSmallUnitCurrency
        ? rawFinal.toFixed(2)
        : String(Math.round(rawFinal));

    const handleDownloadPDF = async () => {
        if (!receiptRef.current || isDownloading) return;
        setIsDownloading(true);
        try {
            const canvas = await html2canvas(receiptRef.current, { scale: 2, useCORS: true });
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5' });

            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();

            let imgWidth = pageWidth;
            let imgHeight = (canvas.height * imgWidth) / canvas.width;
            let x = 0;

            // Если чек выше страницы, уменьшаем, чтобы ничего не обрезалось
            if (imgHeight > pageHeight) {
                imgHeight = pageHeight;
                imgWidth = (canvas.width * imgHeight) / canvas.height;
                x = (pageWidth - imgWidth) / 2;
            }

            pdf.addImage(imgData, 'PNG', x, 0, imgWidth, imgHeight);

            const safeName = (storeName || 'VoxelMarket').replace(/[^\p{L}\p{N}_-]+/gu, '_');
            pdf.save(`Receipt_${safeName}_${Date.now()}.pdf`);
        } finally {
            setIsDownloading(false);
        }
    };

    return (
        <div className="vpc-container">
            <div className="vpc-header">
                <h1>VoxelPrint Calc</h1>
                <p>калькулятор стоимости 3D-печати</p>
            </div>

            <div className="vpc-grid">
                <div className="vpc-form-panel">
                    <div className="vpc-section">
                        <h2 className="vpc-section-title"><FileText size={18} /> Информация</h2>
                        <div className="vpc-input-group-2">
                            <div className="vpc-input-box">
                                <label>Название магазина</label>
                                <input type="text" value={storeName} onChange={e => setStoreName(e.target.value)} placeholder="Например: Voxel Rivo" />
                            </div>
                            <div className="vpc-input-box">
                                <label>Название модели</label>
                                <input type="text" value={modelName} onChange={e => setModelName(e.target.value)} placeholder="Шестерня экструдера" />
                            </div>
                        </div>
                        <div className="vpc-input-box mt-15">
                            <label>Валюта расчетов</label>
                            <select value={baseCurrency} onChange={e => handleCurrencyChange(e.target.value)}>
                                <option value="RUB">Рубли (₽)</option>
                                <option value="AMD">Драмы (֏)</option>
                                <option value="USD">Доллары ($)</option>
                                <option value="EUR">Евро (€)</option>
                            </select>
                        </div>
                    </div>

                    <div className="vpc-section">
                        <h2 className="vpc-section-title"><Box size={18} /> Материал</h2>
                        <div className="vpc-input-group-3">
                            <div className="vpc-input-box">
                                <label>Пластик</label>
                                <select value={plasticType} onChange={e => setPlasticType(e.target.value)}>
                                    <option value="PLA">PLA</option>
                                    <option value="PETG">PETG</option>
                                    <option value="ABS">ABS</option>
                                    <option value="TPU">TPU</option>
                                    <option value="ASA">ASA</option>
                                </select>
                            </div>
                            <div className="vpc-input-box">
                                <label>Вес (грамм)</label>
                                <input type="number" min="0" step="any" value={plasticWeight} onChange={e => setPlasticWeight(e.target.value)} placeholder="0" />
                            </div>
                            <div className="vpc-input-box">
                                <label>Цена за 1 кг ({sym})</label>
                                <input type="number" min="0" step="any" value={plasticPrice} onChange={e => setPlasticPrice(e.target.value)} placeholder="0" />
                            </div>
                        </div>
                    </div>

                    <div className="vpc-section">
                        <h2 className="vpc-section-title"><Printer size={18} /> Печать и Энергия</h2>
                        <div className="vpc-input-group-4">
                            <div className="vpc-input-box">
                                <label>Часы</label>
                                <input type="number" min="0" step="1" value={printHours} onChange={e => setPrintHours(e.target.value)} placeholder="0" />
                            </div>
                            <div className="vpc-input-box">
                                <label>Минуты</label>
                                <input type="number" min="0" max="59" step="1" value={printMinutes} onChange={e => setPrintMinutes(clamp(e.target.value, 0, 59))} placeholder="0" />
                            </div>
                            <div className="vpc-input-box">
                                <label>Мощность (Вт)</label>
                                <input type="number" min="0" step="any" value={powerWatts} onChange={e => setPowerWatts(e.target.value)} placeholder="0" />
                            </div>
                            <div className="vpc-input-box">
                                <label>Тариф за кВт⋅ч ({sym})</label>
                                <input type="number" min="0" step="any" value={electricityRate} onChange={e => setElectricityRate(e.target.value)} placeholder="0" />
                            </div>
                        </div>
                    </div>

                    <div className="vpc-section">
                        <h2 className="vpc-section-title"><User size={18} /> Работа и Риски</h2>
                        <div className="vpc-input-group-4">
                            <div className="vpc-input-box">
                                <label>Износ принтера ({sym}/час)</label>
                                <input type="number" min="0" step="any" value={machineRate} onChange={e => setMachineRate(e.target.value)} placeholder="0" />
                            </div>
                            <div className="vpc-input-box">
                                <label>Постобработка ({sym})</label>
                                <input type="number" min="0" step="any" value={laborCost} onChange={e => setLaborCost(e.target.value)} placeholder="0" />
                            </div>
                            <div className="vpc-input-box">
                                <label>Риск/Брак (%)</label>
                                <input type="number" min="0" step="any" value={defectRate} onChange={e => setDefectRate(e.target.value)} placeholder="0" />
                            </div>
                            <div className="vpc-input-box">
                                <label>Наценка (%)</label>
                                <input type="number" min="0" step="any" value={margin} onChange={e => setMargin(e.target.value)} placeholder="0" />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="vpc-receipt-panel">
                    <div className="vpc-receipt" ref={receiptRef}>
                        <div className="vpc-receipt-header">
                            <h2>{storeName || 'VOXEL RIVO'}</h2>
                            <p>Детализация заказа</p>
                        </div>

                        <div className="vpc-receipt-model">
                            <strong>Модель:</strong><br />
                            {modelName || 'Без названия'}
                        </div>

                        <div className="vpc-receipt-body">
                            <div className="vpc-receipt-row">
                                <span className="vpc-label">Материал ({plasticType}, {weight} г)</span>
                                <span className="vpc-val">{fmt(costMaterial)} {sym}</span>
                            </div>
                            <div className="vpc-receipt-row">
                                <span className="vpc-label">Время печати ({hours} ч {mins} м)</span>
                                <span className="vpc-val">{fmt(costMachine)} {sym}</span>
                            </div>
                            <div className="vpc-receipt-row">
                                <span className="vpc-label">Электричество ({energyKwh.toFixed(2)} кВт⋅ч)</span>
                                <span className="vpc-val">{fmt(costEnergy)} {sym}</span>
                            </div>
                            <div className="vpc-receipt-row">
                                <span className="vpc-label">Подготовка и работа</span>
                                <span className="vpc-val">{fmt(labor)} {sym}</span>
                            </div>
                            <div className="vpc-receipt-row vpc-dashed-border">
                                <span className="vpc-label">Риск / брак ({defect}%)</span>
                                <span className="vpc-val">+ {fmt(costDefectValue)} {sym}</span>
                            </div>
                            <div className="vpc-receipt-row">
                                <span className="vpc-label">Наценка магазина ({marg}%)</span>
                                <span className="vpc-val">+ {fmt(marginValue)} {sym}</span>
                            </div>
                        </div>

                        <div className="vpc-receipt-total">
                            <span>ИТОГО:</span>
                            <span className="vpc-total-price">{finalPriceText} {sym}</span>
                        </div>

                        <div style={{
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            color: '#0f3ba1',
                            padding: '0.8rem',
                            borderRadius: '8px',
                            textAlign: 'center',
                            fontWeight: '900',
                            letterSpacing: '2px',
                            fontSize: '0.9rem'
                        }}>
                            VOXEL PRINT CALC
                        </div>
                    </div>

                    <button className="vpc-download-btn" onClick={handleDownloadPDF} disabled={isDownloading}>
                        <Download size={20} /> {isDownloading ? 'Создаю PDF...' : 'Скачать чек (PDF)'}
                    </button>
                </div>
            </div>
        </div>
    );
}