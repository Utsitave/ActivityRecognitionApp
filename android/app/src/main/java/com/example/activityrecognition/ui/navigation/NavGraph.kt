package com.example.activityrecognition.ui.navigation

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.example.activityrecognition.ui.auth.AuthScreen
import com.example.activityrecognition.ui.collect.CollectScreen

private object Routes {
    const val AUTH = "auth"
    const val COLLECT = "collect"
}

@Composable
fun NavGraph(sessionViewModel: SessionViewModel = hiltViewModel()) {
    val session by sessionViewModel.session.collectAsStateWithLifecycle()

    // Wait for the stored tokens to be read, so a logged-in user does not see the login screen flash.
    if (session is SessionState.Loading) {
        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { CircularProgressIndicator() }
        return
    }

    val navController = rememberNavController()

    // The start destination is fixed at the first composition after Loading. Changing it later would make NavHost
    // build a new graph; instead, all later login/logout navigation is done by the LaunchedEffect below.
    val startDestination = remember {
        if (session is SessionState.LoggedIn) Routes.COLLECT else Routes.AUTH
    }

    // Keep the last logged-in username, so the Collect screen does not show an empty name while it fades out
    // after logout.
    var lastUsername by remember { mutableStateOf("") }
    (session as? SessionState.LoggedIn)?.let { lastUsername = it.username }

    // Follow the session: login/register saves tokens -> collect, logout clears them -> auth.
    // popUpTo(graph) clears the back stack, so the previous screen and its ViewModel are destroyed
    // (e.g. a recording in progress is cancelled on logout).
    LaunchedEffect(session) {
        val target = if (session is SessionState.LoggedIn) Routes.COLLECT else Routes.AUTH
        navController.navigateClearingBackStack(target)
    }

    NavHost(navController = navController, startDestination = startDestination) {
        composable(Routes.AUTH) {
            AuthScreen()
        }
        composable(Routes.COLLECT) {
            CollectScreen(
                username = lastUsername,
                onLogout = sessionViewModel::logout,
            )
        }
    }
}

private fun NavHostController.navigateClearingBackStack(route: String) {
    if (currentDestination?.route == route) return
    navigate(route) {
        popUpTo(graph.id) { inclusive = true }
        launchSingleTop = true
    }
}
