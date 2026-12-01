import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FileUploader } from "@/components/micto/file-uploader";

describe("FileUploader", () => {
  it("validates file size and forwards valid files in local mode", () => {
    const onChange = vi.fn();

    render(
      <FileUploader
        maxSize={1}
        accept={[".pdf"]}
        onChange={onChange}
      />,
    );

    const input = screen.getByLabelText("Upload files", { selector: "input" });
    const badFile = new File(["hello"], "notes.txt", { type: "text/plain" });
    fireEvent.change(input, { target: { files: [badFile] } });

    expect(screen.getByRole("alert")).toHaveTextContent(
      '"notes.txt" has an unsupported file extension or type.',
    );
    expect(onChange).not.toHaveBeenCalled();

    const pdfFile = new File(["%PDF"], "voucher.pdf", {
      type: "application/pdf",
    });
    fireEvent.change(input, { target: { files: [pdfFile] } });

    expect(onChange).toHaveBeenCalledWith([pdfFile]);
  });
});
