package com.example.activityrecognition.ui.collect

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CollectScreen(
    username: String,
    onLogout: () -> Unit,
    viewModel: CollectViewModel = hiltViewModel(),
) {
    val state by viewModel.uiState.collectAsStateWithLifecycle()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(username, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
            Button(onClick = onLogout) { Text("Logout") }
        }

        Spacer(Modifier.height(24.dp))

        if (!viewModel.sensorAvailable) {
            Text("Accelerometer not available on this device.", color = MaterialTheme.colorScheme.error)
            return
        }

        Card(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text("Record Activity", style = MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(12.dp))

                // Activity label picker
                var expanded by remember { mutableStateOf(false) }
                val selectedDisplay = ActivityLabel.entries.first { it.key == state.selectedLabel }.display

                ExposedDropdownMenuBox(expanded = expanded, onExpandedChange = { expanded = it }) {
                    OutlinedTextField(
                        value = selectedDisplay,
                        onValueChange = {},
                        readOnly = true,
                        label = { Text("Activity type") },
                        trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded) },
                        modifier = Modifier
                            .fillMaxWidth()
                            .menuAnchor(),
                    )
                    ExposedDropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
                        ActivityLabel.entries.forEach { label ->
                            DropdownMenuItem(
                                text = { Text(label.display) },
                                onClick = {
                                    viewModel.selectLabel(label.key)
                                    expanded = false
                                },
                            )
                        }
                    }
                }

                Spacer(Modifier.height(16.dp))

                // Sample counter
                if (state.isRecording) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp)
                        Text(
                            "  Recording… ${state.sampleCount} samples (~50 Hz)",
                            style = MaterialTheme.typography.bodySmall,
                            modifier = Modifier.padding(start = 8.dp),
                        )
                    }
                    Spacer(Modifier.height(8.dp))
                }

                // Buttons
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(
                        onClick = { viewModel.startRecording() },
                        enabled = !state.isRecording && !state.isUploading,
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF16A34A)),
                        modifier = Modifier.weight(1f),
                    ) { Text("Start") }

                    Button(
                        onClick = { viewModel.stopAndUpload() },
                        enabled = state.isRecording,
                        colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.error),
                        modifier = Modifier.weight(1f),
                    ) { Text("Stop & Upload") }
                }

                state.statusMessage?.let {
                    Spacer(Modifier.height(8.dp))
                    val isError = it.startsWith("Upload failed") || it.startsWith("No data")
                    Text(
                        it,
                        color = if (isError) MaterialTheme.colorScheme.error else Color(0xFF16A34A),
                        style = MaterialTheme.typography.bodySmall,
                    )
                }

                if (state.isUploading) {
                    Spacer(Modifier.height(8.dp))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp)
                        Text("  Uploading…", style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }

        Spacer(Modifier.height(16.dp))

        Card(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text("How to collect good data", style = MaterialTheme.typography.titleSmall)
                Spacer(Modifier.height(8.dp))
                Text(
                    "• Select the activity you're about to do\n" +
                    "• Hold the phone in your hand or pocket\n" +
                    "• Press Start, perform the activity for 30–60 s, press Stop\n" +
                    "• Collect at least 20 recordings per activity type\n" +
                    "• Vary speed, hand position, and pocket location",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
    }
}
