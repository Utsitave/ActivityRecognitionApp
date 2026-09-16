package com.example.activityrecognition

import android.app.Application
import com.example.activityrecognition.data.local.TokenDataStore
import dagger.hilt.android.HiltAndroidApp
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltAndroidApp
class ActivityRecognitionApp : Application() {

    @Inject lateinit var tokenDataStore: TokenDataStore

    private val applicationScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    override fun onCreate() {
        super.onCreate()
        applicationScope.launch { tokenDataStore.preloadCache() }
    }
}
