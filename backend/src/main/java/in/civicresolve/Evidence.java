package in.civicresolve;

import java.util.Base64;
import java.io.*;
import javax.imageio.ImageIO;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.BAD_REQUEST;

final class Evidence {
    // Decode a bounded JPEG, then write a fresh image without source metadata.
    static String clean(String data) {
        if (data == null || data.isBlank()) return null;
        String prefix = "data:image/jpeg;base64,";
        if (data.length() <= 360000 && data.startsWith(prefix)) {
            var reader = ImageIO.getImageReadersByFormatName("JPEG").next();
            try (var stream = ImageIO.createImageInputStream(new ByteArrayInputStream(
                    Base64.getDecoder().decode(data.substring(prefix.length()))))) {
                reader.setInput(stream);
                if (reader.getWidth(0) <= 1200 && reader.getHeight(0) <= 1200) {
                    var out = new ByteArrayOutputStream();
                    ImageIO.write(reader.read(0), "jpg", out);
                    return prefix + Base64.getEncoder().encodeToString(out.toByteArray());
                }
            } catch (IOException | IllegalArgumentException ignored) {
                // Return a stable client error instead of leaking decoder details.
            } finally {
                reader.dispose();
            }
        }
        throw new ResponseStatusException(BAD_REQUEST, "Choose a smaller JPEG image.");
    }
}
