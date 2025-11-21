import React, { useState } from 'react';

function ShowResultsButton() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleShowList = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:5000/results');
      const data = await response.json();
      setResults(data);
    } catch (error) {
      console.error('Error fetching results:', error);
    }
    setLoading(false);
  };

  return (
    <div>
      <button onClick={handleShowList}>Show the List</button>

      {loading && <p>Loading...</p>}

      {results.length > 0 && (
        <ul>
          {results.map((item, index) => (
            <li key={index}>
              <strong>{item.timestamp}</strong> - {item.filename}
              <ul>
                {item.items.map((fruit, i) => (
                  <li key={i}>
                    {fruit.name}: {fruit.count} ({fruit.condition})
                  </li>
                ))}
              </ul>
              {item.alert && <p style={{ color: 'red' }}>⚠️ Bad fruits detected!</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default ShowResultsButton;
