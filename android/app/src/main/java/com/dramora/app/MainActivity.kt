package com.dramora.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.dramora.app.data.SupabaseProvider
import io.github.jan.supabase.auth.auth
import io.github.jan.supabase.auth.providers.builtin.Email
import kotlinx.coroutines.launch

private val Night = Color(0xFF09090F)
private val Panel = Color(0xFF171522)
private val Violet = Color(0xFF8B5CF6)
private val Pink = Color(0xFFE879F9)
private val MainText = Color(0xFFF8FAFC)
private val Muted = Color(0xFFA1A1AA)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme {
                Surface(modifier = Modifier.fillMaxSize(), color = Night) {
                    DramoraRoot()
                }
            }
        }
    }
}

@Composable
private fun DramoraRoot() {
    var signedIn by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf<String?>(null) }
    var isRegister by remember { mutableStateOf(false) }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    val scope = rememberCoroutineScope()

    if (signedIn) {
        HomeScreen(onSignOut = {
            scope.launch {
                runCatching { SupabaseProvider.client.auth.signOut() }
                signedIn = false
            }
        })
    } else {
        AuthScreen(
            isRegister = isRegister,
            email = email,
            password = password,
            busy = busy,
            message = message,
            configured = SupabaseProvider.isConfigured,
            onEmailChange = { email = it },
            onPasswordChange = { password = it },
            onModeChange = {
                isRegister = it
                message = null
            },
            onSubmit = {
                val normalizedEmail = email.trim()
                if (!android.util.Patterns.EMAIL_ADDRESS.matcher(normalizedEmail).matches()) {
                    message = "Enter a valid email address."
                } else if (password.length < 8) {
                    message = "Password must contain at least 8 characters."
                } else if (!SupabaseProvider.isConfigured) {
                    message = "Supabase configuration is missing. See android/README.md."
                } else {
                    scope.launch {
                        busy = true
                        message = null
                        val result = runCatching {
                            if (isRegister) {
                                SupabaseProvider.client.auth.signUpWith(Email) {
                                    email = normalizedEmail
                                    this.password = password
                                }
                            } else {
                                SupabaseProvider.client.auth.signInWith(Email) {
                                    email = normalizedEmail
                                    this.password = password
                                }
                            }
                        }
                        result.onSuccess {
                            if (isRegister) {
                                message = "Account created. Check your email to verify your address, then sign in."
                                isRegister = false
                                password = ""
                            } else {
                                signedIn = true
                            }
                        }.onFailure {
                            message = it.message?.take(220) ?: "Authentication failed. Try again."
                        }
                        busy = false
                    }
                }
            }
        )
    }
}

@Composable
private fun AuthScreen(
    isRegister: Boolean,
    email: String,
    password: String,
    busy: Boolean,
    message: String?,
    configured: Boolean,
    onEmailChange: (String) -> Unit,
    onPasswordChange: (String) -> Unit,
    onModeChange: (Boolean) -> Unit,
    onSubmit: () -> Unit
) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(Color(0xFF20152F), Night, Night)))
            .padding(horizontal = 24.dp),
        contentAlignment = Alignment.Center
    ) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            horizontalAlignment = Alignment.Start
        ) {
            Text("DRAMORA", color = MainText, fontSize = 34.sp, fontWeight = FontWeight.Black, letterSpacing = 3.sp)
            Text("WHERE EVERY STORY COMES ALIVE.", color = Pink, fontSize = 10.sp, letterSpacing = 2.sp)
            Spacer(Modifier.height(42.dp))
            Text(if (isRegister) "Create your account" else "Welcome back", color = MainText, fontSize = 25.sp, fontWeight = FontWeight.Bold)
            Text(
                if (isRegister) "Join DRAMORA and build your watchlist." else "Sign in to continue your story.",
                color = Muted,
                modifier = Modifier.padding(top = 8.dp, bottom = 24.dp)
            )

            OutlinedTextField(
                value = email,
                onValueChange = onEmailChange,
                modifier = Modifier.fillMaxWidth(),
                label = { Text("Email address") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email)
            )
            Spacer(Modifier.height(12.dp))
            OutlinedTextField(
                value = password,
                onValueChange = onPasswordChange,
                modifier = Modifier.fillMaxWidth(),
                label = { Text("Password") },
                singleLine = true,
                visualTransformation = PasswordVisualTransformation(),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password)
            )
            if (!configured) {
                Text("Supabase setup required before authentication can run.", color = Pink, fontSize = 12.sp, modifier = Modifier.padding(top = 12.dp))
            }
            message?.let {
                Text(it, color = Pink, fontSize = 12.sp, modifier = Modifier.padding(top = 12.dp))
            }
            Spacer(Modifier.height(20.dp))
            Button(
                onClick = onSubmit,
                enabled = !busy,
                modifier = Modifier.fillMaxWidth().height(52.dp),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = Violet)
            ) {
                if (busy) CircularProgressIndicator(color = MainText, strokeWidth = 2.dp, modifier = Modifier.width(20.dp).height(20.dp))
                else Text(if (isRegister) "CREATE ACCOUNT" else "SIGN IN", fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
            }
            Row(
                modifier = Modifier.fillMaxWidth().padding(top = 16.dp),
                horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(if (isRegister) "Already have an account?" else "New to DRAMORA?", color = Muted, fontSize = 13.sp)
                TextButton(onClick = { onModeChange(!isRegister) }) {
                    Text(if (isRegister) "Sign in" else "Create account", color = Pink)
                }
            }
        }
    }
}

@Composable
private fun HomeScreen(onSignOut: () -> Unit) {
    Column(
        modifier = Modifier.fillMaxSize().background(Night).padding(24.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(modifier = Modifier.weight(1f)) {
                Text("DRAMORA", color = MainText, fontSize = 27.sp, fontWeight = FontWeight.Black, letterSpacing = 2.sp)
                Text("WHERE EVERY STORY COMES ALIVE.", color = Pink, fontSize = 9.sp, letterSpacing = 1.5.sp)
            }
            TextButton(onClick = onSignOut) { Text("SIGN OUT", color = Muted) }
        }
        Spacer(Modifier.height(36.dp))
        Text("Your next story starts here.", color = MainText, fontSize = 27.sp, fontWeight = FontWeight.Bold)
        Text("Discover dramas, follow every episode, and keep your favorites close.", color = Muted, modifier = Modifier.padding(top = 10.dp))
        Spacer(Modifier.height(24.dp))
        Box(
            modifier = Modifier.fillMaxWidth().height(190.dp).background(
                Brush.linearGradient(listOf(Violet, Color(0xFF3A1D4D), Panel)),
                RoundedCornerShape(22.dp)
            ).padding(20.dp),
            contentAlignment = Alignment.BottomStart
        ) {
            Column {
                Text("THE DRAMORA EXPERIENCE", color = Color.White.copy(alpha = 0.75f), fontSize = 10.sp, letterSpacing = 1.5.sp)
                Text("Stories worth staying up for.", color = Color.White, fontSize = 22.sp, fontWeight = FontWeight.Bold)
            }
        }
        Spacer(Modifier.height(28.dp))
        Text("COMING INTO FOCUS", color = Pink, fontSize = 11.sp, letterSpacing = 2.sp, fontWeight = FontWeight.Bold)
        Text("The catalog connection is the next milestone. Your account is authenticated with Supabase.", color = Muted, modifier = Modifier.padding(top = 10.dp))
    }
}
