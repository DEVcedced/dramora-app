package com.dramora.app.data

import io.github.jan.supabase.postgrest.from
import io.github.jan.supabase.postgrest.query.Order
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class DramaDto(
    val id: String,
    val title: String,
    val synopsis: String,
    val genre: String,
    @SerialName("release_year") val releaseYear: Int,
    val rating: Double,
    @SerialName("episode_count") val episodeCount: Int,
    @SerialName("poster_url") val posterUrl: String,
    @SerialName("backdrop_url") val backdropUrl: String? = null,
    val badge: String? = null,
    @SerialName("is_featured") val isFeatured: Boolean,
    @SerialName("is_published") val isPublished: Boolean = false
)

@Serializable
data class EpisodeDto(
    val id: String,
    @SerialName("drama_id") val dramaId: String,
    @SerialName("season_number") val seasonNumber: Int,
    @SerialName("episode_number") val episodeNumber: Int,
    val title: String,
    val synopsis: String,
    @SerialName("duration_seconds") val durationSeconds: Int? = null
)

class DramaRepository {
    suspend fun getPublishedDramas(): List<DramaDto> =
        SupabaseProvider.client.from("dramas")
            .select {
                filter { eq("is_published", true) }
                order(column = "is_featured", order = Order.DESCENDING)
                order(column = "title", order = Order.ASCENDING)
                limit(count = 100)
            }
            .decodeList()

    suspend fun getPublishedEpisodes(dramaId: String): List<EpisodeDto> =
        SupabaseProvider.client.from("episodes")
            .select {
                filter {
                    eq("drama_id", dramaId)
                    eq("is_published", true)
                }
                order(column = "season_number", order = Order.ASCENDING)
                order(column = "episode_number", order = Order.ASCENDING)
                limit(count = 300)
            }
            .decodeList()
}
