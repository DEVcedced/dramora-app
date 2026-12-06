package com.dramora.app.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.dramora.app.data.DramaDto
import com.dramora.app.data.DramaRepository
import com.dramora.app.data.EpisodeDto
import com.dramora.app.data.PlaybackRepository
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class CatalogUiState(
    val isLoading: Boolean = false,
    val dramas: List<DramaDto> = emptyList(),
    val selectedDrama: DramaDto? = null,
    val episodes: List<EpisodeDto> = emptyList(),
    val isStartingPlayback: Boolean = false,
    val playbackUrl: String? = null,
    val playbackError: String? = null,
    val error: String? = null
)

class CatalogViewModel(
    private val repository: DramaRepository = DramaRepository(),
    private val playbackRepository: PlaybackRepository = PlaybackRepository()
) : ViewModel() {
    private val _state = MutableStateFlow(CatalogUiState(isLoading = true))
    val state: StateFlow<CatalogUiState> = _state.asStateFlow()

    init {
        refresh()
    }

    fun refresh() {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true, error = null)
            try {
                val dramas = repository.getPublishedDramas()
                _state.value = _state.value.copy(isLoading = false, dramas = dramas)
            } catch (error: CancellationException) {
                throw error
            } catch (error: Exception) {
                _state.value = _state.value.copy(
                    isLoading = false,
                    error = error.message?.take(240) ?: "Unable to load the DRAMORA catalog."
                )
            }
        }
    }

    fun openDrama(drama: DramaDto) {
        viewModelScope.launch {
            _state.value = _state.value.copy(
                selectedDrama = drama,
                episodes = emptyList(),
                isLoading = true,
                playbackUrl = null,
                playbackError = null,
                error = null
            )
            try {
                val episodes = repository.getPublishedEpisodes(drama.id)
                _state.value = _state.value.copy(isLoading = false, episodes = episodes)
            } catch (error: CancellationException) {
                throw error
            } catch (error: Exception) {
                _state.value = _state.value.copy(
                    isLoading = false,
                    error = error.message?.take(240) ?: "Unable to load episodes."
                )
            }
        }
    }

    fun playEpisode(episode: EpisodeDto) {
        viewModelScope.launch {
            _state.value = _state.value.copy(
                isStartingPlayback = true,
                playbackUrl = null,
                playbackError = null
            )
            try {
                val playback = playbackRepository.createPlayback(episode.id)
                _state.value = _state.value.copy(
                    isStartingPlayback = false,
                    playbackUrl = playback.playbackUrl,
                    playbackError = null
                )
            } catch (error: CancellationException) {
                throw error
            } catch (error: Exception) {
                _state.value = _state.value.copy(
                    isStartingPlayback = false,
                    playbackError = error.message?.take(240) ?: "Unable to start playback."
                )
            }
        }
    }

    fun closePlayer() {
        _state.value = _state.value.copy(playbackUrl = null, playbackError = null)
    }

    fun closeDrama() {
        _state.value = _state.value.copy(
            selectedDrama = null,
            episodes = emptyList(),
            playbackUrl = null,
            playbackError = null,
            error = null
        )
    }
}
