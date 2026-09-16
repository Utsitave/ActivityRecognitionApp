package com.example.activityrecognition.data.model

data class LoginRequest(val username: String, val password: String)

data class RegisterRequest(val username: String, val email: String, val password: String)

data class RefreshRequest(val refresh_token: String)

data class TokenResponse(
    val access_token: String,
    val refresh_token: String,
    val token_type: String,
)

data class UserOut(
    val id: Int,
    val username: String,
    val email: String,
    val created_at: Long,
)

data class RegisterResponse(
    val user: UserOut,
    val access_token: String,
    val refresh_token: String,
    val token_type: String,
)

// Sensor data uploaded for NN training
data class SensorSample(val x: Float, val y: Float, val z: Float, val timestamp: Long)

data class SensorWindow(val activity_label: String, val samples: List<SensorSample>)

data class SensorUploadResponse(val id: Int, val sample_count: Int)
