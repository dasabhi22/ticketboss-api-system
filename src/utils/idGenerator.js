// Generate a unique ID using current timestamp and random string
function generateId() {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export default generateId; 
