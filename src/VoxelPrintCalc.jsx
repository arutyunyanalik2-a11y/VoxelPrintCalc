import React, { useState, useRef } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Printer, Settings, DollarSign, Download, FileText, Zap, User, Box } from 'lucide-react';
import './VoxelPrintCalc.css';

const EXCHANGE_RATES = {
    RUB: { RUB: 1, AMD: 4.3, USD: 0.011, EUR: 0.01 },
    AMD: { RUB: 0.23, AMD: 1, USD: 0.0026, EUR: 0.0023 },
    USD: { RUB: 90, AMD: 390, USD: 1, EUR: 0.92 },
    EUR: { RUB: 98, AMD: 420, USD: 1.09, EUR: 1 }
};

const CURRENCY_SYMBOLS = {
    RUB: '₽', AMD: '֏', USD: '$', EUR: '€'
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

    const [laborCost, setLaborCost] = useState('');
    const [defectRate, setDefectRate] = useState('');
    const [margin, setMargin] = useState('');

    const weight = Number(plasticWeight) || 0;
    const priceKg = Number(plasticPrice) || 0;
    const hours = Number(printHours) || 0;
    const mins = Number(printMinutes) || 0;
    const watts = Number(powerWatts) || 0;
    const eRate = Number(electricityRate) || 0;
    const labor = Number(laborCost) || 0;
    const defect = Number(defectRate) || 0;
    const marg = Number(margin) || 0;

    const timeInHours = hours + (mins / 60);

    const costMaterial = (weight / 1000) * priceKg;
    const energyKwh = (watts / 1000) * timeInHours;
    const costEnergy = energyKwh * eRate;

    const baseCost = costMaterial + costEnergy + labor;
    const costDefectValue = baseCost * (defect / 100);
    const costWithDefect = baseCost + costDefectValue;

    const marginValue = costWithDefect * (marg / 100);
    const finalPrice = Math.round(costWithDefect + marginValue);

    const sym = CURRENCY_SYMBOLS[baseCurrency];

    const handleDownloadPDF = async () => {
        if (!receiptRef.current) return;
        const canvas = await html2canvas(receiptRef.current, { scale: 2 });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5' });
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(`Receipt_${storeName || 'VoxelMarket'}_${Date.now()}.pdf`);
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
                            <select value={baseCurrency} onChange={e => setBaseCurrency(e.target.value)}>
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
                                <input type="number" value={plasticWeight} onChange={e => setPlasticWeight(e.target.value)} placeholder="0" />
                            </div>
                            <div className="vpc-input-box">
                                <label>Цена за 1 кг</label>
                                <input type="number" value={plasticPrice} onChange={e => setPlasticPrice(e.target.value)} placeholder="0" />
                            </div>
                        </div>
                    </div>

                    <div className="vpc-section">
                        <h2 className="vpc-section-title"><Printer size={18} /> Печать и Энергия</h2>
                        <div className="vpc-input-group-4">
                            <div className="vpc-input-box">
                                <label>Часы</label>
                                <input type="number" value={printHours} onChange={e => setPrintHours(e.target.value)} placeholder="0" />
                            </div>
                            <div className="vpc-input-box">
                                <label>Минуты</label>
                                <input type="number" value={printMinutes} onChange={e => setPrintMinutes(e.target.value)} placeholder="0" max="59" />
                            </div>
                            <div className="vpc-input-box">
                                <label>Мощность (Вт)</label>
                                <input type="number" value={powerWatts} onChange={e => setPowerWatts(e.target.value)} placeholder="0" />
                            </div>
                            <div className="vpc-input-box">
                                <label>Тариф за кВт⋅ч</label>
                                <input type="number" step="0.1" value={electricityRate} onChange={e => setElectricityRate(e.target.value)} placeholder="0" />
                            </div>
                        </div>
                    </div>

                    <div className="vpc-section">
                        <h2 className="vpc-section-title"><User size={18} /> Работа и Риски</h2>
                        <div className="vpc-input-group-3">
                            <div className="vpc-input-box">
                                <label>Постобработка ({sym})</label>
                                <input type="number" value={laborCost} onChange={e => setLaborCost(e.target.value)} placeholder="0" />
                            </div>
                            <div className="vpc-input-box">
                                <label>Риск/Брак (%)</label>
                                <input type="number" value={defectRate} onChange={e => setDefectRate(e.target.value)} placeholder="0" />
                            </div>
                            <div className="vpc-input-box">
                                <label>Наценка (%)</label>
                                <input type="number" value={margin} onChange={e => setMargin(e.target.value)} placeholder="0" />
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
                                <span className="vpc-val">{costMaterial.toFixed(1)} {sym}</span>
                            </div>
                            <div className="vpc-receipt-row">
                                <span className="vpc-label">Время печати ({hours} ч {mins} м)</span>
                                <span className="vpc-val">—</span>
                            </div>
                            <div className="vpc-receipt-row">
                                <span className="vpc-label">Электричество ({energyKwh.toFixed(2)} кВт⋅ч)</span>
                                <span className="vpc-val">{costEnergy.toFixed(1)} {sym}</span>
                            </div>
                            <div className="vpc-receipt-row">
                                <span className="vpc-label">Подготовка и работа</span>
                                <span className="vpc-val">{labor.toFixed(1)} {sym}</span>
                            </div>
                            <div className="vpc-receipt-row vpc-dashed-border">
                                <span className="vpc-label">Амортизация и брак ({defect}%)</span>
                                <span className="vpc-val">+ {costDefectValue.toFixed(1)} {sym}</span>
                            </div>
                            <div className="vpc-receipt-row">
                                <span className="vpc-label">Наценка магазина ({marg}%)</span>
                                <span className="vpc-val">+ {marginValue.toFixed(1)} {sym}</span>
                            </div>
                        </div>

                        <div className="vpc-receipt-total">
                            <span>ИТОГО:</span>
                            <span className="vpc-total-price">{finalPrice} {sym}</span>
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

                    <button className="vpc-download-btn" onClick={handleDownloadPDF}>
                        <Download size={20} /> Скачать чек (PDF)
                    </button>
                </div>
            </div>
        </div>
    );
}   
