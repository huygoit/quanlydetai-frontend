import { uploadFileDon } from '@/services/api/fileUpload';
import type { TepModule56 } from '@/services/api/module56';
import {
  ACCEPT_PDF_WORD_ZIP,
  laFilePdfWordZip,
  MSG_FILE_PDF_WORD_ZIP,
} from '@/utils/fileAccept';
import { UploadOutlined } from '@ant-design/icons';
import { Button, message, Upload } from 'antd';
import type { ReactNode } from 'react';

/** Upload một file rồi trả object đúng body Module 5–6. */
export function ChonTep({
  maxBytes,
  nhan,
  onCo,
  /** Mặc định chỉ PDF / Word / ZIP */
  chiPdfWordZip = true,
  icon,
  type = 'default',
}: {
  maxBytes: number;
  nhan?: string;
  onCo: (tep: TepModule56) => void;
  chiPdfWordZip?: boolean;
  icon?: ReactNode;
  type?: 'default' | 'dashed' | 'link' | 'primary' | 'text';
}) {
  return (
    // Chặn nổi bọt ra Collapse/row — không gắn stopPropagation trên Button
    // (sẽ làm Upload không mở được hộp chọn file).
    <span
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      style={{ display: 'inline-block' }}
    >
      <Upload
        showUploadList={false}
        maxCount={1}
        accept={chiPdfWordZip ? ACCEPT_PDF_WORD_ZIP : undefined}
        beforeUpload={async (file) => {
          if (chiPdfWordZip && !laFilePdfWordZip(file)) {
            message.error(MSG_FILE_PDF_WORD_ZIP);
            return Upload.LIST_IGNORE;
          }
          if (file.size > maxBytes) {
            message.error(
              `File vượt ${Math.round(maxBytes / 1024 / 1024)}MB`,
            );
            return Upload.LIST_IGNORE;
          }
          try {
            const up = await uploadFileDon(file, { folder: 'module56' });
            onCo({
              fileName: file.name,
              fileUrl: up.url,
              fileSize: file.size,
            });
          } catch (e: any) {
            message.error(e?.message || 'Tải file thất bại');
          }
          return Upload.LIST_IGNORE;
        }}
      >
        <Button
          htmlType="button"
          type={type}
          size="small"
          icon={icon === undefined ? <UploadOutlined /> : icon}
        >
          {nhan || 'Chọn file'}
        </Button>
      </Upload>
    </span>
  );
}
