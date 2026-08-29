import React from 'react';
// Подключаем наш созданный компонент калькулятора
import VoxelPrintCalc from './VoxelPrintCalc'; 
import { Analytics } from "@vercel/analytics/react"

function App() {
  return (
    <div className="App">
      <VoxelPrintCalc />
      <Analytics/>
    </div>
  );
}

export default App;