import React, { useState, useEffect } from 'react';
import { assetService } from '../../services';

export default function AssetDebug() {
  const [response, setResponse] = useState(null);
  const [error, setError] = useState(null);
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Vérifier le token
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    setToken(storedToken);
    setUser(storedUser ? JSON.parse(storedUser) : null);
  }, []);

  const fetchAssets = async () => {
    try {
      const data = await assetService.getAll();
      setResponse(data);
      setError(null);
    } catch (err) {
      setError(err);
      setResponse(null);
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-6">Debug Assets API</h1>
      
      <div className="space-y-4 mb-6">
        <div className="bg-white p-4 rounded shadow">
          <h2 className="font-bold mb-2">1. Token</h2>
          <pre className="bg-gray-100 p-2 rounded text-xs overflow-auto">
            {token ? `${token.substring(0, 50)}...` : '❌ PAS DE TOKEN'}
          </pre>
        </div>

        <div className="bg-white p-4 rounded shadow">
          <h2 className="font-bold mb-2">2. User</h2>
          <pre className="bg-gray-100 p-2 rounded text-xs overflow-auto">
            {user ? JSON.stringify(user, null, 2) : '❌ PAS D\'UTILISATEUR'}
          </pre>
        </div>

        <button
          onClick={fetchAssets}
          className="bg-primary-600 text-white px-4 py-2 rounded hover:bg-primary-700"
        >
          Fetch Assets
        </button>

        {response && (
          <div className="bg-green-50 p-4 rounded shadow">
            <h2 className="font-bold mb-2 text-green-800">✓ Réponse API</h2>
            <pre className="bg-white p-2 rounded text-xs overflow-auto max-h-96 border">
              {JSON.stringify(response, null, 2)}
            </pre>
          </div>
        )}

        {error && (
          <div className="bg-red-50 p-4 rounded shadow">
            <h2 className="font-bold mb-2 text-red-800">❌ Erreur</h2>
            <pre className="bg-white p-2 rounded text-xs overflow-auto border">
              {JSON.stringify(error.response?.data || error.message, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
