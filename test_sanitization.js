// Test the sanitization function
const sanitizeName = (name) => {
  return name
    .replace(/\s+/g, '') // Remove all snpaces
    .replace(/[^a-zA-Z0-9_]/g, '') // Remove special characters except underscore
    .replace(/^[0-9]/, '_$&'); // Ensure it doesn't start with a number
};

// Test cases
const testCases = [
  "User Model",
  "Product Category",
  "Order Item",
  "Customer_Data",
  "123Model",
  "Model@#$%",
  "User-Model",
  "Product.Category",
  "Order Item 123",
  "Customer Data & Info"
];

console.log("Testing sanitization function:");
console.log("=".repeat(50));

testCases.forEach(testCase => {
  const sanitized = sanitizeName(testCase);
  console.log(`"${testCase}" -> "${sanitized}"`);
});

console.log("\nAll test cases completed!"); 