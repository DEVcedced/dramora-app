package com.dramora.app.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.dramora.app.data.DramaDto
import com.dramora.app.data.DramaRepository
import com.dramora.app.data.EpisodeDto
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
    val error: String? = null
)

class CatalogViewModel(
    private val repository: DramaRepository = DramaRepository()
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

    fun closeDrama() {
        _state.value = _state.value.copy(selectedDrama = null, episodes = emptyList(), error = null)
    }
}
