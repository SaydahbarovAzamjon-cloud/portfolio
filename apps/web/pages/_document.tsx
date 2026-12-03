import { Html, Head, Main, NextScript, DocumentProps, DocumentContext } from 'next/document';
import { DocumentHeadTags, DocumentHeadTagsProps, documentGetInitialProps } from '@mui/material-nextjs/v16-pagesRouter';

export default function Document(props: DocumentProps & DocumentHeadTagsProps) {
	return (
		<Html lang={props.locale ?? 'en'}>
			<Head>
				<DocumentHeadTags {...props} />
				<meta name={'robots'} content={'index,follow'} />
				<meta name={'theme-color'} content={'#ff3d00'} />
				<link rel={'icon'} type={'image/svg+xml'} href={'/favicon.svg'} />
				{/* the opening intro plays once per visit: hide it before the first paint when already seen */}
				<script
					dangerouslySetInnerHTML={{
						__html:
							"try{if(sessionStorage.getItem('intro-seen'))document.documentElement.classList.add('intro-seen')}catch(e){}",
					}}
				/>
				<noscript>
					<style>{'.site-intro{display:none}'}</style>
				</noscript>
			</Head>
			<body>
				<Main />
				<NextScript />
			</body>
		</Html>
	);
}

Document.getInitialProps = async (ctx: DocumentContext) => {
	return await documentGetInitialProps(ctx);
};
