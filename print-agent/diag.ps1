
$printerName = "RONGTA 80mm Series Printer"

$code = @"
using System;
using System.Runtime.InteropServices;

public class RawHelper
{
    [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
    public class DOCINFOA
    {
        [MarshalAs(UnmanagedType.LPStr)]
        public string pDocName;
        [MarshalAs(UnmanagedType.LPStr)]
        public string pOutputFile;
        [MarshalAs(UnmanagedType.LPStr)]
        public string pDataType;
    }

    [DllImport("winspool.drv", EntryPoint = "OpenPrinterA", SetLastError = true, CharSet = CharSet.Ansi, ExactSpelling = true, CallingConvention = CallingConvention.StdCall)]
    public static extern bool OpenPrinter([MarshalAs(UnmanagedType.LPStr)] string szPrinter, out IntPtr hPrinter, IntPtr pd);

    [DllImport("winspool.drv", EntryPoint = "ClosePrinter", SetLastError = true, ExactSpelling = true, CallingConvention = CallingConvention.StdCall)]
    public static extern bool ClosePrinter(IntPtr hPrinter);

    [DllImport("winspool.drv", EntryPoint = "StartDocPrinterA", SetLastError = true, CharSet = CharSet.Ansi, ExactSpelling = true, CallingConvention = CallingConvention.StdCall)]
    public static extern bool StartDocPrinter(IntPtr hPrinter, Int32 level, [In, MarshalAs(UnmanagedType.LPStruct)] DOCINFOA di);

    [DllImport("winspool.drv", EntryPoint = "EndDocPrinter", SetLastError = true, ExactSpelling = true, CallingConvention = CallingConvention.StdCall)]
    public static extern bool EndDocPrinter(IntPtr hPrinter);

    [DllImport("winspool.drv", EntryPoint = "StartPagePrinter", SetLastError = true, ExactSpelling = true, CallingConvention = CallingConvention.StdCall)]
    public static extern bool StartPagePrinter(IntPtr hPrinter);

    [DllImport("winspool.drv", EntryPoint = "EndPagePrinter", SetLastError = true, ExactSpelling = true, CallingConvention = CallingConvention.StdCall)]
    public static extern bool EndPagePrinter(IntPtr hPrinter);

    [DllImport("winspool.drv", EntryPoint = "WritePrinter", SetLastError = true, ExactSpelling = true, CallingConvention = CallingConvention.StdCall)]
    public static extern bool WritePrinter(IntPtr hPrinter, IntPtr pBytes, Int32 dwCount, out Int32 dwWritten);

    public static void TestPrint(string szPrinterName, string data)
    {
        Int32 dwWritten = 0;
        IntPtr hPrinter = new IntPtr(0);
        DOCINFOA di = new DOCINFOA();

        di.pDocName = "DIAG TEST";
        di.pDataType = "RAW";

        if (OpenPrinter(szPrinterName, out hPrinter, IntPtr.Zero))
        {
            Console.WriteLine("OpenPrinter: SUCCESS");
            if (StartDocPrinter(hPrinter, 1, di))
            {
                Console.WriteLine("StartDocPrinter: SUCCESS");
                if (StartPagePrinter(hPrinter))
                {
                    Console.WriteLine("StartPagePrinter: SUCCESS");
                    
                    // ESC @ (Init) + Text + LF + LF + CUT
                    // simple text
                    byte[] bytes = System.Text.Encoding.ASCII.GetBytes("\x1B@DIAGNOSTIC TEST PRINT\n\n\n\n\n" + data + "\n\n\n\n\x1DV\x00");

                    IntPtr pUnmanagedBytes = Marshal.AllocCoTaskMem(bytes.Length);
                    Marshal.Copy(bytes, 0, pUnmanagedBytes, bytes.Length);
                    
                    if (WritePrinter(hPrinter, pUnmanagedBytes, bytes.Length, out dwWritten)) {
                         Console.WriteLine("WritePrinter: SUCCESS (" + dwWritten + " bytes)");
                    } else {
                         Console.WriteLine("WritePrinter: FAILED " + Marshal.GetLastWin32Error());
                    }

                    EndPagePrinter(hPrinter);
                    Marshal.FreeCoTaskMem(pUnmanagedBytes);
                }
                EndDocPrinter(hPrinter);
            }
            ClosePrinter(hPrinter);
        }
        else
        {
            Console.WriteLine("OpenPrinter: FAILED " + Marshal.GetLastWin32Error());
        }
    }
}
"@

Add-Type -TypeDefinition $code
[RawHelper]::TestPrint($printerName, "Direct from PowerShell")
