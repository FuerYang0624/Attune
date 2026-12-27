// Run ONLY on a disposable emulator. This tiny loopback origin generates
// non-musical PCM at read time. It does not read files, pair with a computer,
// forward traffic or expose a route to a remote media catalogue.
import java.io.*;
import java.net.*;
import java.nio.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.*;
import java.util.regex.*;

public final class AudioOrigin {
    static final int RATE = 48000, PORT = 37893;
    static String policy = "private, max-age=600";
    public static void main(String[] args) throws IOException {
        if (args.length > 0 && "--no-store".equals(args[0])) policy = "no-store";
        try (ServerSocket server = new ServerSocket(PORT, 12, InetAddress.getByName("127.0.0.1"))) {
            ExecutorService pool = Executors.newFixedThreadPool(6);
            System.out.println("Device PCM fixture ready");
            while (true) {
                Socket client = server.accept();
                pool.execute(() -> serve(client));
            }
        }
    }

    private static void serve(Socket client) {
        try (Socket socket = client) {
            socket.setSoTimeout(5000);
            BufferedReader req = new BufferedReader(new InputStreamReader(socket.getInputStream(), StandardCharsets.US_ASCII));
            String method = req.readLine();
            Matcher file = Pattern.compile("(GET|HEAD) /([1-3])\\.wav HTTP/1\\.[01]").matcher(method == null ? "" : method);
            if (!file.matches()) return;
            int id = Integer.parseInt(file.group(2)), seconds = 46+id;
            int bytes = seconds*RATE*4, size = 44+bytes, start = 0, end = size-1;
            boolean partial = false;
            for (int i=0;i<80;i++) {
                String header = req.readLine();
                if (header == null || header.isEmpty()) break;
                Matcher range = Pattern.compile("Range: bytes=(\\d+)-(\\d*)",Pattern.CASE_INSENSITIVE).matcher(header);
                if (range.matches()) {
                    partial = true;
                    start = Integer.parseInt(range.group(1));
                    if (!range.group(2).isEmpty()) end = Math.min(end,Integer.parseInt(range.group(2)));
                }
            }
            if (end<start) return;
            String headers = "HTTP/1.1 "+(partial ? "206 Partial Content" : "200 OK")+"\r\nConnection: close\r\n"+
                "Content-Type: audio/wav\r\nCache-Control: "+policy+"\r\nAccept-Ranges: bytes\r\n"+
                "ETag: \"pcm-"+id+"\"\r\nContent-Length: "+(end-start+1)+"\r\n"+
                (partial ? "Content-Range: bytes "+start+"-"+end+"/"+size+"\r\n" : "")+"\r\n";
            OutputStream out = socket.getOutputStream();
            out.write(headers.getBytes(StandardCharsets.US_ASCII));
            System.out.println(id+" "+start+"-"+end);
            if ("HEAD".equals(file.group(1))) return;
            byte[] head = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN)
                .putInt(0x46464952).putInt(bytes+36).putInt(0x45564157).putInt(0x20746d66)
                .putInt(16).putShort((short)1).putShort((short)2).putInt(RATE).putInt(RATE*4)
                .putShort((short)4).putShort((short)16).putInt(0x61746164).putInt(bytes).array();
            byte[] block = new byte[32768];
            for (int pos=start;pos<=end;pos+=block.length) {
                int n=Math.min(block.length,end-pos+1);
                for (int j=0;j<n;j++) {
                    int index=pos+j;
                    // Very quiet bipolar test noise, distinct for each stream.
                    int noise=(index/2*1664525 + id*1013904223)>>26;
                    block[j]=index<44 ? head[index] : (byte)(noise >> ((index%2)*8));
                }
                out.write(block,0,n);
            }
        } catch (IOException | NumberFormatException ignored) { /* Closed probe */ }
    }
}
