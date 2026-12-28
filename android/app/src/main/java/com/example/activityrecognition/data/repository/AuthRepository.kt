package com.example.activityrecognition.data.repository

import com.example.activityrecognition.data.api.ApiService
import com.example.activityrecognition.data.local.TokenDataStore
import com.example.activityrecognition.data.model.LoginRequest
import com.example.activityrecognition.data.model.RegisterRequest
import javax.inject.Inject
import javax.inject.Singleton

sealed class AuthResult {
    data class Success(val username: String) : AuthResult()
    data class Error(val message: String) : AuthResult()
}

@Singleton
class AuthRepository @Inject constructor(
    private val api: ApiService,
    private val tokenStore: TokenDataStore,
) {
    /** Emits the logged-in username, or null when there is no stored session. */
    val sessionUsernameFlow = tokenStore.sessionUsernameFlow

    suspend fun login(username: String, password: String): AuthResult {
        return try {
            val response = api.login(LoginRequest(username, password))
            if (response.isSuccessful) {
                val body = response.body()!!
                tokenStore.saveTokens(body.access_token, body.refresh_token, username)
                AuthResult.Success(username)
            } else {
                AuthResult.Error("Invalid credentials")
            }
        } catch (e: Exception) {
            AuthResult.Error("Cannot reach server: ${e.message}")
        }
    }

    suspend fun register(username: String, email: String, password: String): AuthResult {
        return try {
            val response = api.register(RegisterRequest(username, email, password))
            if (response.isSuccessful) {
                val body = response.body()!!
                tokenStore.saveTokens(body.access_token, body.refresh_token, body.user.username)
                AuthResult.Success(body.user.username)
            } else {
                AuthResult.Error("Username or email already taken")
            }
        } catch (e: Exception) {
            AuthResult.Error("Cannot reach server: ${e.message}")
        }
    }

    suspend fun logout() = tokenStore.clearTokens()
}
