package br.com.xtream.player;

import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.KeyEvent;
import android.widget.FrameLayout;
import android.widget.TextView;
import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat;
import androidx.media3.common.C;
import androidx.media3.common.Format;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.common.TrackSelectionParameters;
import androidx.media3.datasource.DefaultDataSource;
import androidx.media3.datasource.DefaultHttpDataSource;
import androidx.media3.datasource.HttpDataSource;
import androidx.media3.exoplayer.DefaultRenderersFactory;
import androidx.media3.exoplayer.ExoPlaybackException;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.Renderer;
import androidx.media3.exoplayer.audio.AudioSink;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;
import androidx.media3.exoplayer.trackselection.DefaultTrackSelector;
import androidx.media3.extractor.DefaultExtractorsFactory;
import androidx.media3.extractor.text.ttml.TtmlNode;
import androidx.media3.ui.PlayerView;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/* loaded from: classes.dex */
public class PlayerActivity extends AppCompatActivity {
    static final String KEY_UHD_FAILED = "uhd_failed";
    private static final int ORANGE = Color.parseColor("#FF6B1A");
    static final String PREFS = "mgplaytv";
    private static final String USER_AGENT = "IPTVSmartersPro/3.1.5.1 (Linux; Android 12; SM-G998B Build/SP1A.210812.016; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/96.0.4664.104 Mobile Safari/537.36";
    static volatile String pendingPayload;
    private TrackSelectionParameters baseParams;
    private TextView errorView;
    private TextView infoView;
    private ExoPlayer player;
    private PlayerView playerView;
    private final List<String> urls = new ArrayList();
    private final List<String> titles = new ArrayList();
    private final List<String> groups = new ArrayList();
    private int index = 0;
    private boolean live = false;
    private long startAt = 0;
    private int audioRetries = 0;
    private int ioRetries = 0;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable hideInfo = new Runnable() { // from class: br.com.xtream.player.PlayerActivity$$ExternalSyntheticLambda0
        @Override // java.lang.Runnable
        public final void run() {
            PlayerActivity.this.lambda$new$0();
        }
    };
    private final Runnable hideNotice = new Runnable() { // from class: br.com.xtream.player.PlayerActivity$$ExternalSyntheticLambda1
        @Override // java.lang.Runnable
        public final void run() {
            PlayerActivity.this.lambda$new$1();
        }
    };

    /* JADX INFO: Access modifiers changed from: private */
    public /* synthetic */ void lambda$new$0() {
        TextView textView = this.infoView;
        if (textView != null) {
            textView.setVisibility(8);
        }
    }

    @Override // androidx.fragment.app.FragmentActivity, androidx.activity.ComponentActivity, androidx.core.app.ComponentActivity, android.app.Activity
    protected void onCreate(Bundle bundle) {
        super.onCreate(bundle);
        getWindow().addFlags(128);
        hideSystemUI();
        readPayload(getIntent());
        if (this.urls.isEmpty()) {
            finish();
            return;
        }
        FrameLayout frameLayout = new FrameLayout(this);
        frameLayout.setBackgroundColor(ViewCompat.MEASURED_STATE_MASK);
        PlayerView playerView = new PlayerView(this);
        this.playerView = playerView;
        playerView.setKeepScreenOn(true);
        this.playerView.setShowBuffering(2);
        this.playerView.setControllerAutoShow(false);
        this.playerView.setControllerShowTimeoutMs(3500);
        this.playerView.setControllerHideOnTouch(true);
        this.playerView.setUseController(!this.live);
        frameLayout.addView(this.playerView, new FrameLayout.LayoutParams(-1, -1));
        TextView textView = new TextView(this);
        this.infoView = textView;
        textView.setTextColor(-1);
        this.infoView.setTextSize(2, 20.0f);
        this.infoView.setTypeface(Typeface.DEFAULT_BOLD);
        int dp = dp(14);
        this.infoView.setPadding(dp(6) + dp, dp, dp(6) + dp, dp);
        GradientDrawable gradientDrawable = new GradientDrawable();
        gradientDrawable.setColor(Color.parseColor("#D90A0A10"));
        gradientDrawable.setCornerRadius(dp(14));
        gradientDrawable.setStroke(dp(2), ORANGE);
        this.infoView.setBackground(gradientDrawable);
        FrameLayout.LayoutParams layoutParams = new FrameLayout.LayoutParams(-2, -2, 8388659);
        layoutParams.setMargins(dp(32), dp(28), dp(32), 0);
        frameLayout.addView(this.infoView, layoutParams);
        TextView textView2 = new TextView(this);
        this.errorView = textView2;
        textView2.setTextColor(-1);
        this.errorView.setTextSize(2, 18.0f);
        this.errorView.setGravity(17);
        this.errorView.setPadding(dp(24), dp(24), dp(24), dp(24));
        this.errorView.setVisibility(8);
        frameLayout.addView(this.errorView, new FrameLayout.LayoutParams(-2, -2, 17));
        setContentView(frameLayout);
        DefaultMediaSourceFactory defaultMediaSourceFactory = new DefaultMediaSourceFactory(new DefaultDataSource.Factory(this, new DefaultHttpDataSource.Factory().setUserAgent(USER_AGENT).setAllowCrossProtocolRedirects(true).setConnectTimeoutMs(15000).setReadTimeoutMs(AccessibilityNodeInfoCompat.EXTRA_DATA_TEXT_CHARACTER_LOCATION_ARG_MAX_LENGTH)), new DefaultExtractorsFactory().setConstantBitrateSeekingEnabled(true));
        DefaultTrackSelector defaultTrackSelector = new DefaultTrackSelector(this);
        defaultTrackSelector.setParameters(defaultTrackSelector.buildUponParameters().setExceedRendererCapabilitiesIfNecessary(true).setExceedVideoConstraintsIfNecessary(true).setExceedAudioConstraintsIfNecessary(true).setTunnelingEnabled(false).setPreferredAudioLanguage("pt").setPreferredTextLanguage("pt"));
        ExoPlayer build = new ExoPlayer.Builder(this, new DefaultRenderersFactory(this).setEnableDecoderFallback(true).setExtensionRendererMode(2)).setMediaSourceFactory(defaultMediaSourceFactory).setTrackSelector(defaultTrackSelector).build();
        this.player = build;
        this.baseParams = build.getTrackSelectionParameters();
        this.player.addListener(new Player.Listener() { // from class: br.com.xtream.player.PlayerActivity.1
            @Override // androidx.media3.common.Player.Listener
            public void onPlaybackStateChanged(int i) {
                if (i == 3) {
                    PlayerActivity.this.ioRetries = 0;
                    if (PlayerActivity.this.audioRetries < 2) {
                        PlayerActivity.this.errorView.setVisibility(8);
                    }
                }
                if (i != 4 || PlayerActivity.this.live || PlayerActivity.this.index >= PlayerActivity.this.urls.size() - 1) {
                    return;
                }
                PlayerActivity playerActivity = PlayerActivity.this;
                playerActivity.playIndex(playerActivity.index + 1);
            }

            @Override // androidx.media3.common.Player.Listener
            public void onPlayerError(PlaybackException playbackException) {
                PlayerActivity.this.handleError(playbackException);
            }
        });
        this.playerView.setPlayer(this.player);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) { // from class: br.com.xtream.player.PlayerActivity.2
            @Override // androidx.activity.OnBackPressedCallback
            public void handleOnBackPressed() {
                if (!PlayerActivity.this.live && PlayerActivity.this.playerView.isControllerFullyVisible()) {
                    PlayerActivity.this.playerView.hideController();
                } else {
                    PlayerActivity.this.finishWithResult();
                }
            }
        });
        playIndex(this.index);
    }

    private void readPayload(Intent intent) {
        String str;
        try {
            str = pendingPayload;
            if (str == null) {
                str = intent.getStringExtra("payload");
            }
        } catch (Exception unused) {
            finish();
        }
        if (str == null) {
            finish();
            return;
        }
        JSONObject jSONObject = new JSONObject(str);
        this.live = jSONObject.optBoolean("live", false);
        this.index = jSONObject.optInt("index", 0);
        this.startAt = jSONObject.optLong("startAt", 0L);
        JSONArray jSONArray = jSONObject.getJSONArray("items");
        for (int i = 0; i < jSONArray.length(); i++) {
            JSONObject jSONObject2 = jSONArray.getJSONObject(i);
            this.urls.add(jSONObject2.optString("url"));
            this.titles.add(jSONObject2.optString("title"));
            this.groups.add(jSONObject2.optString("group"));
        }
        int i2 = this.index;
        if (i2 < 0 || i2 >= this.urls.size()) {
            this.index = 0;
        }
    }

    /* JADX INFO: Access modifiers changed from: private */
    public void playIndex(int i) {
        if (this.player == null || this.urls.isEmpty()) {
            return;
        }
        if (i < 0) {
            i = this.urls.size() - 1;
        }
        if (i >= this.urls.size()) {
            i = 0;
        }
        this.index = i;
        this.errorView.setVisibility(8);
        this.audioRetries = 0;
        this.ioRetries = 0;
        this.player.setTrackSelectionParameters(this.baseParams);
        String str = this.urls.get(i);
        MediaItem.Builder uri = new MediaItem.Builder().setUri(Uri.parse(str));
        if (str.contains(".m3u8")) {
            uri.setMimeType(MimeTypes.APPLICATION_M3U8);
        }
        if (this.live || this.startAt <= 0) {
            this.player.setMediaItem(uri.build());
        } else {
            this.player.setMediaItem(uri.build(), this.startAt);
            this.startAt = 0L;
        }
        this.player.prepare();
        this.player.setPlayWhenReady(true);
        showInfo();
    }

    private Format failingFormat(PlaybackException playbackException) {
        if (!(playbackException instanceof ExoPlaybackException)) {
            return null;
        }
        ExoPlaybackException exoPlaybackException = (ExoPlaybackException) playbackException;
        if (exoPlaybackException.type == 1) {
            return exoPlaybackException.rendererFormat;
        }
        return null;
    }

    private static boolean hasCause(Throwable th, Class<?> cls) {
        int i = 0;
        while (th != null && i < 10) {
            if (cls.isInstance(th)) {
                return true;
            }
            i++;
            th = th.getCause();
        }
        return false;
    }

    private static int httpCode(Throwable th) {
        int i = 0;
        while (th != null && i < 10) {
            if (!(th instanceof HttpDataSource.InvalidResponseCodeException)) {
                i++;
                th = th.getCause();
            } else {
                return ((HttpDataSource.InvalidResponseCodeException) th).responseCode;
            }
        }
        return 0;
    }

    private void retryKeepingPosition() {
        long currentPosition = this.live ? -9223372036854775807L : this.player.getCurrentPosition();
        this.player.prepare();
        if (currentPosition != C.TIME_UNSET && currentPosition > 0) {
            this.player.seekTo(currentPosition);
        }
        this.player.setPlayWhenReady(true);
    }

    /* JADX INFO: Access modifiers changed from: private */
    public void handleError(PlaybackException playbackException) {
        String str;
        String str2;
        int i;
        Format failingFormat = failingFormat(playbackException);
        String str3 = (failingFormat == null || failingFormat.sampleMimeType == null) ? "" : failingFormat.sampleMimeType;
        boolean z = str3.startsWith("audio/") || hasCause(playbackException, AudioSink.InitializationException.class) || hasCause(playbackException, AudioSink.WriteException.class) || hasCause(playbackException, AudioSink.ConfigurationException.class);
        if (z && this.audioRetries == 0) {
            this.audioRetries = 1;
            this.player.setTrackSelectionParameters(this.baseParams.buildUpon().setPreferredAudioMimeTypes(MimeTypes.AUDIO_AC3, MimeTypes.AUDIO_AAC, MimeTypes.AUDIO_E_AC3, MimeTypes.AUDIO_MPEG).build());
            retryKeepingPosition();
            return;
        }
        if (z && this.audioRetries == 1) {
            this.audioRetries = 2;
            this.player.setTrackSelectionParameters(this.baseParams.buildUpon().setTrackTypeDisabled(1, true).build());
            retryKeepingPosition();
            showNotice("O áudio deste vídeo (" + niceCodec(str3) + ") não é compatível com este aparelho.\nReproduzindo sem som.");
            return;
        }
        int i2 = playbackException.errorCode;
        boolean z2 = i2 == 2001 || i2 == 2002 || i2 == 2000 || i2 == 1002;
        if (z2 && (i = this.ioRetries) < 2) {
            this.ioRetries = i + 1;
            if (i2 == 1002) {
                this.player.seekToDefaultPosition();
            }
            retryKeepingPosition();
            return;
        }
        int httpCode = httpCode(playbackException);
        if (httpCode > 0) {
            str2 = "O servidor recusou este " + (this.live ? "canal" : "vídeo") + " (código " + httpCode + ").";
        } else if (z2) {
            str2 = "Falha de conexão com o servidor.\nVerifique a internet e tente de novo.";
        } else if (str3.startsWith("video/") || i2 == 4001 || i2 == 4004 || i2 == 4005 || i2 == 4002) {
            boolean z3 = failingFormat != null && (failingFormat.height >= 2000 || failingFormat.width >= 3800);
            if (failingFormat == null || failingFormat.height <= 0) {
                str = "";
            } else {
                str = z3 ? " em 4K" : " em " + failingFormat.height + TtmlNode.TAG_P;
            }
            str2 = "Este aparelho não consegue reproduzir o vídeo" + str + " (" + niceCodec(str3) + ").\nSe houver, escolha a versão FHD/HD do mesmo título.";
            if (z3) {
                getSharedPreferences(PREFS, 0).edit().putBoolean(KEY_UHD_FAILED, true).apply();
                str2 = str2 + "\nO conteúdo 4K será ocultado neste aparelho (dá para reativar em Minha conta).";
            }
        } else if (i2 == 3001 || i2 == 3003) {
            str2 = "O arquivo deste vídeo está com formato inválido no servidor.";
        } else {
            str2 = this.live ? "Este canal não está disponível agora." : "Não foi possível reproduzir este conteúdo.";
        }
        this.errorView.setText(str2 + "\n" + (this.live ? "Use ↑ ↓ para trocar de canal." : "Aperte Voltar para escolher outro.") + "\n\n" + (playbackException.getErrorCodeName() + (failingFormat != null ? " · " + describe(failingFormat) : "")));
        this.errorView.setVisibility(0);
    }

    private static String niceCodec(String str) {
        if (str == null || str.isEmpty()) {
            return "formato desconhecido";
        }
        str.hashCode();
        switch (str) {
            case "audio/eac3-joc":
                return "Dolby Atmos";
            case "video/dolby-vision":
                return "Dolby Vision";
            case "video/av01":
                return "AV1";
            case "video/hevc":
                return "HEVC/H.265";
            case "audio/vnd.dts.hd;profile=lbr":
            case "audio/vnd.dts":
            case "audio/vnd.dts.hd":
                return "DTS";
            case "audio/ac3":
                return "Dolby Digital";
            case "video/avc":
                return "H.264";
            case "audio/eac3":
                return "Dolby Digital Plus";
            case "audio/true-hd":
                return "Dolby TrueHD";
            case "video/x-vnd.on2.vp9":
                return "VP9";
            default:
                return str;
        }
    }

    private static String describe(Format format) {
        StringBuilder sb = new StringBuilder(niceCodec(format.sampleMimeType));
        if (format.codecs != null) {
            sb.append(" ").append(format.codecs);
        }
        if (format.width > 0 && format.height > 0) {
            sb.append(" ").append(format.width).append("x").append(format.height);
        }
        if (format.channelCount > 0) {
            sb.append(" ").append(format.channelCount).append("ch");
        }
        return sb.toString();
    }

    /* JADX INFO: Access modifiers changed from: private */
    public /* synthetic */ void lambda$new$1() {
        TextView textView = this.errorView;
        if (textView != null) {
            textView.setVisibility(8);
        }
    }

    private void showNotice(String str) {
        this.errorView.setText(str);
        this.errorView.setVisibility(0);
        this.handler.removeCallbacks(this.hideNotice);
        this.handler.postDelayed(this.hideNotice, 6000L);
    }

    private void showInfo() {
        String str = this.titles.get(this.index);
        String str2 = this.groups.get(this.index);
        TextView textView = this.infoView;
        if (this.live) {
            str = str + (str2.isEmpty() ? "" : "\n" + str2);
        }
        textView.setText(str);
        this.infoView.setVisibility(0);
        this.handler.removeCallbacks(this.hideInfo);
        this.handler.postDelayed(this.hideInfo, 4000L);
    }

    @Override // androidx.appcompat.app.AppCompatActivity, androidx.core.app.ComponentActivity, android.app.Activity, android.view.Window.Callback
    public boolean dispatchKeyEvent(KeyEvent keyEvent) {
        if (this.player != null && keyEvent.getAction() == 0) {
            int keyCode = keyEvent.getKeyCode();
            boolean z = !this.live && this.playerView.isControllerFullyVisible();
            if (this.live) {
                if (keyCode == 19 || keyCode == 166) {
                    playIndex(this.index - 1);
                    return true;
                }
                if (keyCode == 20 || keyCode == 167) {
                    playIndex(this.index + 1);
                    return true;
                }
                if (keyCode == 23 || keyCode == 66 || keyCode == 21 || keyCode == 22) {
                    showInfo();
                    return true;
                }
            } else if (!z) {
                if (keyCode == 22 || keyCode == 90) {
                    ExoPlayer exoPlayer = this.player;
                    exoPlayer.seekTo(exoPlayer.getCurrentPosition() + Renderer.DEFAULT_DURATION_TO_PROGRESS_US);
                    this.playerView.showController();
                    return true;
                }
                if (keyCode == 21 || keyCode == 89) {
                    ExoPlayer exoPlayer2 = this.player;
                    exoPlayer2.seekTo(Math.max(0L, exoPlayer2.getCurrentPosition() - Renderer.DEFAULT_DURATION_TO_PROGRESS_US));
                    this.playerView.showController();
                    return true;
                }
                if ((keyCode == 20 || keyCode == 167) && this.urls.size() > 1) {
                    playIndex(this.index + 1);
                    return true;
                }
                if ((keyCode == 19 || keyCode == 166) && this.urls.size() > 1) {
                    playIndex(this.index - 1);
                    return true;
                }
                if (keyCode == 23 || keyCode == 66) {
                    this.playerView.showController();
                    return true;
                }
            }
            if (keyCode == 85 || keyCode == 62) {
                this.player.setPlayWhenReady(!r15.getPlayWhenReady());
                return true;
            }
        }
        return super.dispatchKeyEvent(keyEvent);
    }

    /* JADX INFO: Access modifiers changed from: private */
    public void finishWithResult() {
        Intent intent = new Intent();
        intent.putExtra("index", this.index);
        ExoPlayer exoPlayer = this.player;
        if (exoPlayer != null && !this.live) {
            long duration = exoPlayer.getDuration();
            intent.putExtra("position", this.player.getCurrentPosition());
            if (duration == C.TIME_UNSET) {
                duration = -1;
            }
            intent.putExtra("duration", duration);
        }
        setResult(-1, intent);
        // Fire TV: o Fire Stick tem poucos decodificadores de video em hardware
        // (muitas vezes so um). Se o ExoPlayer so for liberado no onDestroy, que
        // o Android chama segundos depois, o preview da lista (WebView) volta a
        // tocar com o decodificador ainda preso aqui e a imagem trava.
        // Por isso o player e liberado antes de fechar a tela.
        releasePlayer();
        finish();
    }

    private void releasePlayer() {
        this.handler.removeCallbacksAndMessages(null);
        ExoPlayer exoPlayer = this.player;
        if (exoPlayer != null) {
            this.player = null;
            try {
                exoPlayer.stop();
                exoPlayer.clearVideoSurface();
            } catch (Exception ignored) {
            }
            if (this.playerView != null) {
                this.playerView.setPlayer(null);
            }
            exoPlayer.release();
        }
    }

    @Override // androidx.fragment.app.FragmentActivity, android.app.Activity
    protected void onPause() {
        super.onPause();
        if (isFinishing()) {
            releasePlayer();
            return;
        }
        ExoPlayer exoPlayer = this.player;
        if (exoPlayer != null) {
            exoPlayer.setPlayWhenReady(false);
        }
    }

    @Override // androidx.fragment.app.FragmentActivity, android.app.Activity
    protected void onResume() {
        super.onResume();
        hideSystemUI();
        ExoPlayer exoPlayer = this.player;
        if (exoPlayer != null) {
            exoPlayer.setPlayWhenReady(true);
        }
    }

    @Override // androidx.appcompat.app.AppCompatActivity, androidx.fragment.app.FragmentActivity, android.app.Activity
    protected void onDestroy() {
        releasePlayer();
        super.onDestroy();
    }

    private int dp(int i) {
        return Math.round(i * getResources().getDisplayMetrics().density);
    }

    private void hideSystemUI() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat insetsController = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        insetsController.hide(WindowInsetsCompat.Type.systemBars());
        insetsController.setSystemBarsBehavior(2);
    }
}
