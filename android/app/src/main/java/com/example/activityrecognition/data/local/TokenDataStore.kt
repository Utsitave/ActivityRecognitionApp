package com.example.activityrecognition.data.local

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import javax.inject.Inject
import javax.inject.Singleton

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "auth")

@Singleton
class TokenDataStore @Inject constructor(@ApplicationContext private val context: Context) {

    private val ACCESS_TOKEN = stringPreferencesKey("access_token")
    private val REFRESH_TOKEN = stringPreferencesKey("refresh_token")
    private val USERNAME = stringPreferencesKey("username")

    val accessTokenFlow = context.dataStore.data.map { it[ACCESS_TOKEN] }
    val refreshTokenFlow = context.dataStore.data.map { it[REFRESH_TOKEN] }
    val usernameFlow = context.dataStore.data.map { it[USERNAME] }

    // Single source of truth for "is someone logged in": the username, but only while an access token exists.
    val sessionUsernameFlow = context.dataStore.data.map { prefs ->
        if (prefs[ACCESS_TOKEN] != null) prefs[USERNAME] else null
    }

    // Synchronous in-memory cache — read by the OkHttp interceptor without blocking.
    @Volatile private var cachedToken: String? = null

    fun getCachedToken(): String? = cachedToken

    // Call once at app startup to warm the cache from disk.
    suspend fun preloadCache() {
        cachedToken = accessTokenFlow.first()
    }

    suspend fun saveTokens(accessToken: String, refreshToken: String, username: String) {
        cachedToken = accessToken
        context.dataStore.edit { prefs ->
            prefs[ACCESS_TOKEN] = accessToken
            prefs[REFRESH_TOKEN] = refreshToken
            prefs[USERNAME] = username
        }
    }

    suspend fun clearTokens() {
        cachedToken = null
        context.dataStore.edit { prefs ->
            prefs.remove(ACCESS_TOKEN)
            prefs.remove(REFRESH_TOKEN)
            prefs.remove(USERNAME)
        }
    }

    suspend fun getAccessToken(): String? = accessTokenFlow.first()
    suspend fun getRefreshToken(): String? = refreshTokenFlow.first()
}
