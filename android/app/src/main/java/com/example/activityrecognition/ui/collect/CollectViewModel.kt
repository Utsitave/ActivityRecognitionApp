package com.example.activityrecognition.ui.collect

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.activityrecognition.data.model.SensorSample
import com.example.activityrecognition.data.repository.SensorRepository
import com.example.activityrecognition.data.repository.UploadResult
import com.example.activityrecognition.sensor.AccelerometerManager
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.util.Collections
import javax.inject.Inject

data class CollectUiState(
    val isRecording: Boolean = false,
    val sampleCount: Int = 0,
    val selectedLabel: String = ActivityLabel.WALKING.key,
    val statusMessage: String? = null,
    val isUploading: Boolean = false,
)

enum class ActivityLabel(val key: String, val display: String) {
    WALKING("walking", "Walking"),
    RUNNING("running", "Running"),
    CYCLING("cycling", "Cycling"),
    SITTING("sitting", "Sitting"),
    STANDING("standing", "Standing"),
    OTHER("other", "Other"),
}

@HiltViewModel
class CollectViewModel @Inject constructor(
    private val accelerometerManager: AccelerometerManager,
    private val sensorRepository: SensorRepository,
) : ViewModel() {

    private val _uiState = MutableStateFlow(CollectUiState())
    val uiState = _uiState.asStateFlow()

    private val collectedSamples: MutableList<SensorSample> = Collections.synchronizedList(mutableListOf())
    private var recordingJob: Job? = null

    val sensorAvailable get() = accelerometerManager.isAvailable

    fun selectLabel(label: String) = _uiState.update { it.copy(selectedLabel = label) }

    fun startRecording() {
        if (_uiState.value.isRecording) return
        collectedSamples.clear()
        _uiState.update { it.copy(isRecording = true, sampleCount = 0, statusMessage = null) }

        recordingJob = viewModelScope.launch {
            accelerometerManager.sampleFlow().collect { sample ->
                collectedSamples.add(sample)
                _uiState.update { it.copy(sampleCount = collectedSamples.size) }
            }
        }
    }

    fun stopAndUpload() {
        recordingJob?.cancel()
        recordingJob = null
        val samples = synchronized(collectedSamples) { collectedSamples.toList() }
        val label = _uiState.value.selectedLabel
        _uiState.update { it.copy(isRecording = false, isUploading = true, statusMessage = null) }

        if (samples.isEmpty()) {
            _uiState.update { it.copy(isUploading = false, statusMessage = "No data recorded.") }
            return
        }

        viewModelScope.launch {
            when (val result = sensorRepository.uploadWindow(label, samples)) {
                is UploadResult.Success ->
                    _uiState.update {
                        it.copy(isUploading = false, sampleCount = 0,
                            statusMessage = "Uploaded ${result.sampleCount} samples.")
                    }
                is UploadResult.Error ->
                    _uiState.update {
                        it.copy(isUploading = false,
                            statusMessage = "Upload failed: ${result.message}")
                    }
            }
        }
    }

    override fun onCleared() {
        super.onCleared()
        recordingJob?.cancel()
    }
}
