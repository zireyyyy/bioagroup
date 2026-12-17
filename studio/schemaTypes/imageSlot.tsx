import {ImageIcon} from '@sanity/icons/Image'
import {defineField, defineType} from 'sanity'
import {CurrentImage} from '../components/CurrentImage'
import {supportsMobileImage} from '../../cms/image-targets.mjs'
import {REGISTRY} from '../lib/registry'

const slotsWithMobile = new Set(
  Object.values(REGISTRY.pages).flatMap(page => page.images.filter(supportsMobileImage).map(slot => slot.id)),
)

const imageOptions = {hotspot: true, accept: 'image/jpeg,image/png,image/webp'}
const isSvg = (assetRef?: string) => assetRef?.endsWith('-svg')

const altRule = (lang: 'VI' | 'EN') => (Rule: any) =>
  Rule.max(160).custom((value: string | undefined, ctx: any) => {
    const hasImage = Boolean(ctx.document?.image?.asset)
    if (hasImage && !String(value || '').trim()) return `Cần mô tả ảnh (${lang}) khi đã chọn ảnh mới`
    return true
  })

// One document per image position on the website (seeded from cms/registry.json). Editors replace the image;
// the frame (ratio, fit, size) stays the one the owner already approved.
export const imageSlot = defineType({
  name: 'imageSlot',
  title: 'Vị trí ảnh',
  type: 'document',
  icon: ImageIcon,
  fields: [
    defineField({name: 'title', title: 'Vị trí', type: 'string', readOnly: true}),
    defineField({name: 'pageLabel', title: 'Trang', type: 'string', readOnly: true}),
    defineField({name: 'section', title: 'Mục trên trang', type: 'string', readOnly: true}),
    defineField({
      name: 'image',
      type: 'image',
      title: 'Ảnh mới (BIO-A) · Ảnh chính',
      description:
        'Tải JPEG, PNG hoặc WebP. Website dùng ảnh này cho các khung của vị trí, trừ bản điện thoại nếu bạn chọn ảnh riêng bên dưới. Để trống để dùng ảnh mặc định của website.',
      options: imageOptions,
      validation: Rule => Rule.custom(value => !isSvg(value?.asset?._ref) || 'Chỉ nhận ảnh JPEG, PNG hoặc WebP'),
    }),
    defineField({
      name: 'mobileImage',
      type: 'image',
      title: 'Ảnh riêng cho điện thoại (tùy chọn)',
      description:
        'Chọn ảnh có bố cục hợp với khung điện thoại. Với ảnh đầu Trang chủ, đặt chủ thể gần giữa và chừa nền phía trên cho chữ. Để trống để website cắt ảnh chính theo khung điện thoại.',
      options: imageOptions,
      hidden: ({document}) => typeof document?.slotId !== 'string' || !slotsWithMobile.has(document.slotId),
      validation: Rule => Rule.custom((value, {document}) => {
        if (!value?.asset || typeof document?.slotId !== 'string' || !slotsWithMobile.has(document.slotId)) return true
        if (!(document.image as {asset?: unknown} | undefined)?.asset) return 'Hãy chọn ảnh chính trước khi chọn ảnh điện thoại'
        return !isSvg(value.asset._ref) || 'Chỉ nhận ảnh JPEG, PNG hoặc WebP'
      }),
    }),
    defineField({name: 'altVi', title: 'Mô tả ảnh (tiếng Việt)', description: 'Đọc bởi trình đọc màn hình và Google. Ví dụ: "Dây chuyền chiết rót kem tại nhà máy Bio-A".', type: 'string', validation: altRule('VI')}),
    defineField({name: 'altEn', title: 'Mô tả ảnh (tiếng Anh)', type: 'string', validation: altRule('EN')}),
    defineField({
      name: 'currentUrl',
      title: 'Ảnh tham chiếu và kích thước khung',
      type: 'string',
      readOnly: true,
      components: {input: CurrentImage},
    }),
    defineField({name: 'frameInfo', title: 'Khung ảnh', type: 'string', readOnly: true, hidden: true}),
    defineField({name: 'page', type: 'string', readOnly: true, hidden: true}),
    defineField({name: 'slotId', type: 'string', readOnly: true, hidden: true}),
    defineField({name: 'order', type: 'number', readOnly: true, hidden: true}),
  ],
  orderings: [{title: 'Thứ tự trên trang', name: 'order', by: [{field: 'order', direction: 'asc'}]}],
  preview: {
    select: {title: 'title', section: 'section', image: 'image', current: 'currentUrl'},
    prepare({title, section, image, current}) {
      return {
        title,
        subtitle: (image?.asset ? '✔ Đã thay · ' : '') + (section || ''),
        media: image?.asset ? image : current ? <img src={current} alt="" style={{objectFit: 'cover'}} /> : ImageIcon,
      } as any
    },
  },
})
