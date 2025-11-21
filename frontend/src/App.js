import React, { useState } from 'react';
import './App.css';

function App() {
  const [image, setImage] = useState(null);
  const [items, setItems] = useState([]);
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');

  const handleImageChange = (e) => {
    setImage(e.target.files[0]);
  };

  const handleUpload = async () => {
    if (!image) return;
    const formData = new FormData();
    formData.append('file', image);

    try {
      const response = await fetch('http://localhost:5000/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      setItems(data.items || []);
      setAlertMessage(data.message || '');
      setShowHistory(false);
    } catch (error) {
      console.error("Upload error:", error);
    }
  };

  const handleShowHistory = async () => {
    try {
      const res = await fetch('http://localhost:5000/results');
      const data = await res.json();
      setHistory(data.reverse());
      setShowHistory(true);
    } catch (error) {
      console.error("Error fetching history:", error);
    }
  };

  return (
    <div className="App">
      <header>🍎 Food Quality Analyzer</header>

      <div className="upload-section">
        <h2>Upload Fruit Image</h2>
        <input type="file" accept="image/*" onChange={handleImageChange} />
        <br /><br />
        <button onClick={handleUpload}>Submit</button>
        <button onClick={handleShowHistory}>Show Previous Results</button>
      </div>

      {!showHistory ? (
        <>
          {alertMessage && (
            <div className={`alert ${alertMessage.includes("bad") ? 'bad' : 'good'}`}>
              {alertMessage}
            </div>
          )}

          <div className="results-section">
            <h2>Detected Items</h2>
            {items.length === 0 ? (
              <p>No fruits detected yet.</p>
            ) : (
              <ul>
                {items.map((item, index) => (
                  <li key={index}>
                    <strong>{item.name}</strong> (x{item.count}) - {item.condition}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      ) : (
        <div className="results-section">
          <h2>Previous Results</h2>
          <ul>
            {history.map((entry, index) => (
              <li key={index}>
                <p><strong>{entry.timestamp}</strong> - {entry.filename}</p>
                <ul>
                  {entry.items.map((item, idx) => (
                    <li key={idx}>
                      {item.name} (x{item.count}) - {item.condition}
                    </li>
                  ))}
                </ul>
                {entry.alert && (
                  <p className="alert bad">⚠️ Bad fruits detected!</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <footer>© 2025 Food Analyzer Project</footer>
    </div>
  );
}

export default App;
