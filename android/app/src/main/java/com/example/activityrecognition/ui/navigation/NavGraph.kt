package com.example.activityrecognition.ui.navigation

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import com.example.activityrecognition.ui.auth.AuthScreen
import com.example.activityrecognition.ui.collect.CollectScreen

@Composable
fun NavGraph() {
    var loggedInUsername by rememberSaveable { mutableStateOf<String?>(null) }

    if (loggedInUsername == null) {
        AuthScreen(onAuthenticated = { username -> loggedInUsername = username })
    } else {
        CollectScreen(
            username = loggedInUsername!!,
            onLogout = { loggedInUsername = null },
        )
    }
}
