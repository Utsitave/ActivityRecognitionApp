package com.example.activityrecognition.ui.navigation

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.activityrecognition.data.repository.AuthRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.io.IOException
import javax.inject.Inject

sealed interface SessionState {
    /** Stored tokens have not been read yet. */
    data object Loading : SessionState
    data object LoggedOut : SessionState
    data class LoggedIn(val username: String) : SessionState
}

/**
 * Single source of truth for the logged-in state. It is derived from the tokens stored in DataStore, so logging
 * in, logging out and restarting the app all go through the same path.
 */
@HiltViewModel
class SessionViewModel @Inject constructor(
    private val authRepository: AuthRepository,
) : ViewModel() {

    val session: StateFlow<SessionState> = authRepository.sessionUsernameFlow
        .map<String?, SessionState> { username ->
            if (username != null) SessionState.LoggedIn(username) else SessionState.LoggedOut
        }
        // An unreadable/corrupt prefs file must not crash the app at startup: treat it as logged out.
        .catch { e -> if (e is IOException) emit(SessionState.LoggedOut) else throw e }
        .stateIn(viewModelScope, SharingStarted.Eagerly, SessionState.Loading)

    fun logout() {
        viewModelScope.launch { authRepository.logout() }
    }
}
