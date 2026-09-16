package com.example.activityrecognition.data.repository

import com.example.activityrecognition.data.api.ApiService
import com.example.activityrecognition.data.model.SensorSample
import com.example.activityrecognition.data.model.SensorWindow
import javax.inject.Inject
import javax.inject.Singleton

sealed class UploadResult {
    data class Success(val sampleCount: Int) : UploadResult()
    data class Error(val message: String) : UploadResult()
}

@Singleton
class SensorRepository @Inject constructor(private val api: ApiService) {

    suspend fun uploadWindow(label: String, samples: List<SensorSample>): UploadResult {
        return try {
            val response = api.uploadSensorWindow(SensorWindow(label, samples))
            if (response.isSuccessful) {
                UploadResult.Success(response.body()!!.sample_count)
            } else {
                UploadResult.Error("Upload failed: ${response.code()}")
            }
        } catch (e: Exception) {
            UploadResult.Error("Cannot reach server: ${e.message}")
        }
    }
}
