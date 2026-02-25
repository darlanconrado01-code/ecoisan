async function testAPI() {
    try {
        const res = await fetch('http://localhost:3000/api/meta/campaigns');
        console.log("Status:", res.status);
        const data = await res.json();
        console.log("Data length:", data.length);
        console.log("First item:", data[0]);
    } catch (e) {
        console.error("Fetch error:", e.message);
    }
}

testAPI();
