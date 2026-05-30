const axios = require("axios");

async function Log(stack, level, packageName, message) {
  const token = process.env.LOG_TOKEN;
  if (!token) {
    console.error('Missing LOG_TOKEN environment variable. Set it before running this script.');
    process.exit(1);
  }

  try {
    const response = await axios({
      method: "post",
      url: "http://4.224.186.213/evaluation-service/logs",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      data: {
        stack,
        level,
        package: packageName,
        message,
      },
    });

    console.log("Log created successfully:");
    console.log(response.data);
  } catch (error) {
    console.log("Status:", error.response?.status);
    console.log("Error Data:", error.response?.data);
    console.log("Message:", error.message);
  }
}

// Test log
Log("backend", "error", "handler", "received string, expected bool");
