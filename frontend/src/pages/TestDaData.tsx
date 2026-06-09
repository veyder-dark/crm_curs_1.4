import { useState } from 'react';

export default function TestDaData() {
  const [logs, setLogs] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  
  const addLog = (msg: string) => {
    const time = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, `${time} - ${msg}`]);
  };
  
  const testApi = async () => {
    setLogs([]);
    setLoading(true);
    
    const testInns = ['7707083893', '7710040719', '7743500011', '7814093764'];
    
    for (const testInn of testInns) {
      addLog(`\n=== Testing INN: ${testInn} ===`);
      
      try {
        const response = await fetch('http://localhost:3001/api/dadata/party', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: testInn })
        });
        
        addLog(`Status: ${response.status}`);
        
        const data = await response.json();
        addLog(`Suggestions: ${data.suggestions?.length || 0}`);
        
        if (data.suggestions && data.suggestions.length > 0) {
          addLog(`FOUND: ${data.suggestions[0].value}`);
          addLog(`Full data: ${JSON.stringify(data.suggestions[0]).substring(0, 200)}`);
          break;
        }
        
      } catch (e: any) {
        addLog(`ERROR: ${e.message}`);
      }
    }
    
    setLoading(false);
  };
  
  return (
    <div style={{ padding: 40, fontFamily: 'monospace' }}>
      <h1>Test DaData - Multiple INNs</h1>
      <button onClick={testApi} disabled={loading} style={{ padding: '8px 20px', marginBottom: 20 }}>
        {loading ? 'Testing...' : 'Test Multiple INNs'}
      </button>
      <pre style={{ background: '#222', color: '#0f0', padding: 20 }}>{logs.join('\n')}</pre>
    </div>
  );
}