package com.example.activityrecognition.data.api

import com.example.activityrecognition.data.model.LoginRequest
import com.example.activityrecognition.data.model.RefreshRequest
import com.example.activityrecognition.data.model.RegisterRequest
import com.example.activityrecognition.data.model.RegisterResponse
import com.example.activityrecognition.data.model.SensorUploadResponse
import com.example.activityrecognition.data.model.SensorWindow
import com.example.activityrecognition.data.model.TokenResponse
import com.example.activityrecognition.data.model.UserOut
import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST

interface ApiService {
    @POST("login")
    suspend fun login(@Body request: LoginRequest): Response<TokenResponse>

    @POST("register")
    suspend fun register(@Body request: RegisterRequest): Response<RegisterResponse>

    @GET("me")
    suspend fun getMe(): Response<UserOut>

    @POST("token/refresh")
    suspend fun refreshToken(@Body request: RefreshRequest): Response<TokenResponse>

    @POST("data/sensor")
    suspend fun uploadSensorWindow(@Body window: SensorWindow): Response<SensorUploadResponse>
}
