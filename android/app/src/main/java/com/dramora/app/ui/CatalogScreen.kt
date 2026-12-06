package com.dramora.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.dramora.app.data.DramaDto
import com.dramora.app.data.EpisodeDto

private val CatalogNight = Color(0xFF09090F)
private val CatalogPanel = Color(0xFF171522)
private val CatalogPink = Color(0xFFE879F9)
private val CatalogMuted = Color(0xFFA1A1AA)
private val CatalogText = Color(0xFFF8FAFC)

@Composable
fun CatalogScreen(
    onSignOut: () -> Unit,
    viewModel: CatalogViewModel = viewModel()
) {
    val state by viewModel.state.collectAsState()
    var studioOpen by remember { mutableStateOf(false) }

    if (studioOpen) {
        StudioScreen(onBack = { studioOpen = false })
        return
    }

    Column(
        modifier = Modifier.fillMaxSize().background(CatalogNight).padding(horizontal = 20.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(top = 18.dp, bottom = 18.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text("DRAMORA", color = CatalogText, fontSize = 26.sp, fontWeight = FontWeight.Black, letterSpacing = 2.sp)
                Text("WHERE EVERY STORY COMES ALIVE.", color = CatalogPink, fontSize = 9.sp, letterSpacing = 1.4.sp)
            }
            TextButton(onClick = { studioOpen = true }) { Text("STUDIO", color = CatalogPink) }
            TextButton(onClick = onSignOut) { Text("SIGN OUT", color = CatalogMuted) }
        }

        val selected = state.selectedDrama
        if (selected != null) {
            TextButton(onClick = viewModel::closeDrama) { Text("← BACK TO CATALOG", color = CatalogPink) }
            Text(selected.title, color = CatalogText, fontSize = 26.sp, fontWeight = FontWeight.Bold)
            Text("${selected.genre}  •  ${selected.releaseYear}  •  ★ ${selected.rating}", color = CatalogMuted, modifier = Modifier.padding(top = 6.dp))
            Text(selected.synopsis, color = CatalogMuted, modifier = Modifier.padding(top = 14.dp, bottom = 18.dp))
            Text("EPISODES", color = CatalogPink, fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 2.sp)

            state.playbackUrl?.let { playbackUrl ->
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                    Text("NOW PLAYING", color = CatalogPink, fontSize = 10.sp, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                    TextButton(onClick = viewModel::closePlayer) { Text("CLOSE PLAYER", color = CatalogMuted) }
                }
                DramoraVideoPlayer(playbackUrl = playbackUrl)
            }
            if (state.isStartingPlayback) {
                PlaybackLoading()
            }
            state.playbackError?.let { error ->
                Text(error, color = CatalogPink, fontSize = 12.sp, modifier = Modifier.padding(vertical = 8.dp))
            }

            when {
                state.isLoading -> CircularProgressIndicator(color = CatalogPink, modifier = Modifier.padding(24.dp))
                state.episodes.isEmpty() -> Text("No published episodes are available yet.", color = CatalogMuted, modifier = Modifier.padding(top = 14.dp))
                else -> LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(state.episodes, key = { it.id }) { episode ->
                        EpisodeRow(episode, onPlay = { viewModel.playEpisode(episode) })
                    }
                }
            }
        } else {
            Text("Your next story starts here.", color = CatalogText, fontSize = 25.sp, fontWeight = FontWeight.Bold)
            Text("Explore the latest stories from the DRAMORA catalog.", color = CatalogMuted, modifier = Modifier.padding(top = 7.dp, bottom = 20.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("FEATURED & TRENDING", color = CatalogPink, fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.5.sp, modifier = Modifier.weight(1f))
                TextButton(onClick = viewModel::refresh) { Text("REFRESH", color = CatalogMuted) }
            }
            when {
                state.isLoading && state.dramas.isEmpty() -> CircularProgressIndicator(color = CatalogPink, modifier = Modifier.padding(24.dp))
                state.error != null && state.dramas.isEmpty() -> {
                    Text(state.error ?: "Catalog unavailable.", color = CatalogPink, modifier = Modifier.padding(top = 12.dp))
                    TextButton(onClick = viewModel::refresh) { Text("TRY AGAIN", color = CatalogText) }
                }
                state.dramas.isEmpty() -> Text("No published dramas yet.", color = CatalogMuted)
                else -> LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    items(state.dramas, key = { it.id }) { drama ->
                        DramaRow(drama = drama, onClick = { viewModel.openDrama(drama) })
                    }
                }
            }
            if (state.error != null && state.dramas.isNotEmpty()) {
                Text(state.error ?: "", color = CatalogPink, fontSize = 11.sp, modifier = Modifier.padding(vertical = 8.dp))
            }
        }
    }
}

@Composable
private fun DramaRow(drama: DramaDto, onClick: () -> Unit) {
    Column(
        modifier = Modifier.fillMaxWidth()
            .background(CatalogPanel, RoundedCornerShape(16.dp))
            .clickable(onClick = onClick)
            .padding(16.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(drama.title, color = CatalogText, fontWeight = FontWeight.Bold, fontSize = 17.sp, modifier = Modifier.weight(1f))
            if (drama.isFeatured) Text("FEATURED", color = CatalogPink, fontSize = 9.sp, fontWeight = FontWeight.Bold)
        }
        Text("${drama.genre}  •  ${drama.releaseYear}  •  ★ ${drama.rating}", color = CatalogMuted, fontSize = 12.sp, modifier = Modifier.padding(top = 5.dp))
        Text(drama.synopsis, color = CatalogMuted, fontSize = 13.sp, maxLines = 2, modifier = Modifier.padding(top = 9.dp))
        Text("${drama.episodeCount} episodes  ·  VIEW DETAILS →", color = CatalogPink, fontSize = 10.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(top = 12.dp))
    }
}

@Composable
private fun EpisodeRow(episode: EpisodeDto, onPlay: () -> Unit) {
    Column(
        modifier = Modifier.fillMaxWidth()
            .background(CatalogPanel, RoundedCornerShape(12.dp))
            .padding(14.dp)
    ) {
        Text("S${episode.seasonNumber} · EP ${episode.episodeNumber}", color = CatalogPink, fontSize = 10.sp, fontWeight = FontWeight.Bold)
        Text(episode.title, color = CatalogText, fontWeight = FontWeight.SemiBold, modifier = Modifier.padding(top = 4.dp))
        Text(episode.synopsis, color = CatalogMuted, fontSize = 12.sp, modifier = Modifier.padding(top = 5.dp))
        episode.durationSeconds?.let {
            Text("${it / 60} min", color = CatalogMuted, fontSize = 10.sp, modifier = Modifier.padding(top = 6.dp))
        }
        TextButton(onClick = onPlay, modifier = Modifier.padding(top = 4.dp)) {
            Text("PLAY EPISODE  ▶", color = CatalogPink, fontWeight = FontWeight.Bold)
        }
    }
}
