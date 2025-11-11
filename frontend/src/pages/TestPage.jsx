import React from 'react';

export default function TestPage() {
  console.log('✅ TEST PAGE LOADED');
  
  return (
    <div className="p-8">
      <h1 className="text-4xl font-bold mb-4">TEST PAGE</h1>
      <p className="text-xl">Si vous voyez cette page, React fonctionne !</p>
      <div className="mt-4 bg-green-100 p-4 rounded">
        <p>✅ React OK</p>
        <p>✅ Routing OK</p>
        <p>✅ Ouvrez la console (F12) pour voir le log</p>
      </div>
    </div>
  );
}
