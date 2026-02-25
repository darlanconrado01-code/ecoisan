async function test() {
    try {
        const res = await fetch('https://n8nisan.ecossistemad3.com.br/webhook-test/aaafb60f-a9c6-43ff-820d-2b22e937903b', {
            method: 'POST',
            body: JSON.stringify({ test: 'EcoIsan Connection Test' }),
            headers: { 'Content-Type': 'application/json' }
        });
        console.log('Status N8N:', res.status);
        const text = await res.text();
        console.log('Resposta N8N:', text);
    } catch (e: any) {
        console.error('Erro N8N:', e.message);
    }
}
test();
