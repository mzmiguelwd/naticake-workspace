import { useState } from "react";

function App() {
  const [dbStatus, setDbStatus] = useState<string>("Esperando prueba...");

  const probarConexion = async () => {
    setDbStatus("Conectando...");

    // Vite inyecta la variable que configuramos en Vercel, o usa localhost si estás en tu PC
    const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3000";

    try {
      const response = await fetch(`${apiUrl}/api/health`);

      if (!response.ok) throw new Error("Error en la respuesta del servidor");

      const data = await response.json();
      // Formateamos el JSON para que se vea bonito en pantalla
      setDbStatus(JSON.stringify(data, null, 2));
    } catch (error: any) {
      setDbStatus(`Fallo la conexión: ${error.message}`);
    }
  };

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif" }}>
      <h1>Panel de Control Naticake</h1>
      <button
        onClick={probarConexion}
        style={{
          padding: "10px 20px",
          cursor: "pointer",
          background: "#333",
          color: "white",
          borderRadius: "5px",
        }}
      >
        Probar conexión Backend & Base de Datos
      </button>

      <div
        style={{
          marginTop: "20px",
          padding: "15px",
          background: "#f5f5f5",
          borderRadius: "5px",
        }}
      >
        <h3>Respuesta del servidor:</h3>
        <pre>{dbStatus}</pre>
      </div>
    </div>
  );
}

export default App;
