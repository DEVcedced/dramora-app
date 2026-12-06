package com.dramora.app.data

import io.ktor.client.HttpClient
import io.ktor.client.engine.android.Android
import io.ktor.client.request.post
import io.ktor.client.request.header
import io.ktor.client.request.setBody
import io.ktor.http.ContentType
import io.ktor.http.contentType
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import io.github.jan.supabase.auth.auth
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

data class PlaybackInfo(
    val playbackUrl: String,
    val expiresInSeconds: Int
)

class PlaybackRepository {
    suspend fun createPlayback(episodeId: String): PlaybackInfo = withContext(Dispatchers.IO) {
        require(episodeId.isNotBlank() && episodeId.length <= 120) { "Invalid episode." }
        val baseUrl = com.dramora.app.BuildConfig.DRAMORA_API_BASE_URL.trimEnd('/')
        require(baseUrl.startsWith("https://")) {
            "Set DRAMORA_API_BASE_URL to your deployed HTTPS DRAMORA website URL."
        }
        val token = SupabaseProvider.client.auth.currentAccessTokenOrNull()
            ?: throw IllegalStateException("Your session expired. Sign in again.")

        val connection = (URL("$baseUrl/api/playback").openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            connectTimeout = 15_000
            readTimeout = 20_000
            doOutput = true
            setRequestProperty("Authorization", "Bearer $token")
            setRequestProperty("Content-Type", "application/json")
            setRequestProperty("Accept", "application/json")
        }

        try {
            connection.outputStream.use { output ->
                output.write(JSONObject().put("episodeId", episodeId).toString().toByteArray(Charsets.UTF_8))
            }
            val status = connection.responseCode
            val stream = if (status in 200..299) connection.inputStream else connection.errorStream
            val payload = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
            val json = runCatching { JSONObject(payload) }.getOrNull()
            if (status !in 200..299) {
                throw IllegalStateException(json?.optString("error")?.takeIf { it.isNotBlank() }
                    ?: "Unable to start playback (HTTP $status).")
            }
            val playbackUrl = json?.optString("playbackUrl").orEmpty()
            if (!playbackUrl.startsWith("https://videodelivery.net/")) {
                throw IllegalStateException("The playback service returned an invalid video URL.")
            }
            PlaybackInfo(
                playbackUrl = playbackUrl,
                expiresInSeconds = json?.optInt("expiresInSeconds", 3600) ?: 3600
            )
        } finally {
            connection.disconnect()
        }
    }
}
