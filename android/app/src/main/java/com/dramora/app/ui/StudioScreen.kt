package com.dramora.app.ui

import androidx.compose.foundation.background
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
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.dramora.app.data.DramaDto
import com.dramora.app.data.SupabaseProvider
import io.github.jan.supabase.postgrest.from
import kotlinx.coroutines.launch
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

private val StudioBg = Color(0xFF09090F)
private val StudioPanel = Color(0xFF171522)
private val StudioAccent = Color(0xFFE879F9)
private val StudioText = Color(0xFFF8FAFC)
private val StudioMuted = Color(0xFFA1A1AA)

@Serializable
private data class AdminMembership(@SerialName("user_id") val userId: String)

@Composable
fun StudioScreen(onBack: () -> Unit) {
    var loading by remember { mutableStateOf(true) }
    var authorized by remember { mutableStateOf(false) }
    var dramas by remember { mutableStateOf<List<DramaDto>>(emptyList()) }
    var error by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(Unit) {
        scope.launch {
            loading = true
            error = null
            try {
                val client = SupabaseProvider.client
                val memberships = client.from("admin_users").select().decodeList<AdminMembership>()
                authorized = memberships.isNotEmpty()
                if (authorized) {
                    dramas = client.from("dramas").select().decodeList<DramaDto>()
                }
            } catch (exception: Exception) {
                error = exception.message?.take(200) ?: "Unable to verify Studio access."
            } finally {
                loading = false
            }
        }
    }

    Column(
        modifier = Modifier.fillMaxSize().background(StudioBg).padding(20.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text("DRAMORA STUDIO", color = StudioText, fontSize = 23.sp, fontWeight = FontWeight.Black, letterSpacing = 1.5.sp)
                Text("CONTENT MANAGEMENT", color = StudioAccent, fontSize = 10.sp, letterSpacing = 1.5.sp)
            }
            TextButton(onClick = onBack) { Text("BACK", color = StudioMuted) }
        }
        when {
            loading -> CircularProgressIndicator(color = StudioAccent, modifier = Modifier.padding(24.dp))
            error != null -> Text(error ?: "Studio unavailable.", color = StudioAccent, modifier = Modifier.padding(top = 20.dp))
            !authorized -> {
                Surface(
                    modifier = Modifier.fillMaxWidth().padding(top = 28.dp),
                    color = StudioPanel,
                    shape = RoundedCornerShape(16.dp)
                ) {
                    Column(modifier = Modifier.padding(20.dp)) {
                        Text("Studio access is disabled", color = StudioText, fontSize = 19.sp, fontWeight = FontWeight.Bold)
                        Text(
                            "This account is not listed in the DRAMORA admin allowlist. Ask the project owner to grant administrator access after your account is registered and verified.",
                            color = StudioMuted,
                            modifier = Modifier.padding(top = 10.dp)
                        )
                    }
                }
            }
            else -> {
                Text("CONTENT OVERVIEW", color = StudioAccent, fontSize = 11.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(top = 26.dp, bottom = 12.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    MetricCard("DRAMAS", dramas.size.toString(), Modifier.weight(1f))
                    MetricCard("PUBLISHED", dramas.count { it.isPublished }.toString(), Modifier.weight(1f))
                    MetricCard("DRAFTS", dramas.count { !it.isPublished }.toString(), Modifier.weight(1f))
                }
                Text("DRAMA CATALOG", color = StudioAccent, fontSize = 11.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(top = 24.dp, bottom = 10.dp))
                if (dramas.isEmpty()) {
                    Text("No drama records found.", color = StudioMuted)
                } else {
                    LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(dramas, key = { it.id }) { drama ->
                            Surface(color = StudioPanel, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth()) {
                                Column(modifier = Modifier.padding(14.dp)) {
                                    Text(drama.title, color = StudioText, fontWeight = FontWeight.SemiBold)
                                    Text("${drama.genre} · ${drama.releaseYear}", color = StudioMuted, fontSize = 12.sp, modifier = Modifier.padding(top = 4.dp))
                                    Text(if (drama.isPublished) "PUBLISHED" else "DRAFT", color = StudioAccent, fontSize = 10.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(top = 6.dp))
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun MetricCard(label: String, value: String, modifier: Modifier = Modifier) {
    Surface(modifier = modifier, color = StudioPanel, shape = RoundedCornerShape(12.dp)) {
        Column(modifier = Modifier.padding(12.dp)) {
            Text(value, color = StudioText, fontSize = 23.sp, fontWeight = FontWeight.Bold)
            Text(label, color = StudioMuted, fontSize = 9.sp, fontWeight = FontWeight.Bold)
        }
    }
}
